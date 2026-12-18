<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlayerController extends Controller
{
    /**
     * Mengambil profil pemain aktif, XP, level, dan ringkasan progress
     */
    public function profile(): JsonResponse
    {
        $user = DB::table('users')->first();
        if (!$user) {
            return response()->json(['message' => 'No active user found'], 404);
        }

        $profile = DB::table('player_profiles')
            ->where('user_id', $user->id)
            ->first();

        $completedQuestsCount = DB::table('quest_progress')
            ->where('user_id', $user->id)
            ->whereIn('status', ['completed', 'mastered'])
            ->count();

        $totalQuestsCount = DB::table('quest_progress')
            ->where('user_id', $user->id)
            ->count();

        // Riwayat transaksi XP terakhir
        $recentXp = DB::table('xp_transactions')
            ->where('user_id', $user->id)
            ->orderBy('id', 'desc')
            ->limit(5)
            ->get();

        // Inventory item pemain
        $inventory = DB::table('player_inventory')
            ->join('items', 'player_inventory.item_id', '=', 'items.id')
            ->where('player_inventory.user_id', $user->id)
            ->select('items.*', 'player_inventory.quantity')
            ->get();

        $spentCoins = abs((int) DB::table('xp_transactions')
            ->where('user_id', $user->id)
            ->where('source_type', 'shop_purchase')
            ->sum('amount'));
        $logicCoins = max(0, ($profile->total_xp ?? 0) - $spentCoins);

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
            'profile' => $profile,
            'stats' => [
                'completed_quests' => $completedQuestsCount,
                'total_quests' => $totalQuestsCount,
                'xp_to_next_level' => max(0, ($profile->account_level * 200) - $profile->total_xp),
                'logic_coins' => $logicCoins,
            ],
            'recent_xp' => $recentXp,
            'inventory' => $inventory,
        ]);
    }

    /**
     * Klaim hadiah XP dari Peti Harta Karun di map (idempoten per chest_id)
     * POST /api/player/claim-chest
     */
    public function claimChest(Request $request): JsonResponse
    {
        $request->validate([
            'chest_id' => 'required|integer',
            'xp_reward' => 'required|integer|min:1|max:500',
            'label' => 'nullable|string|max:100',
        ]);

        $user = DB::table('users')->first();
        if (!$user) {
            return response()->json(['message' => 'No active user found'], 404);
        }

        $chestId = (int) $request->input('chest_id');
        $xpReward = (int) $request->input('xp_reward');
        $label = $request->input('label', 'Peti Harta Karun');

        $alreadyClaimed = DB::table('xp_transactions')
            ->where('user_id', $user->id)
            ->where('source_type', 'treasure_chest')
            ->where('source_id', $chestId)
            ->exists();

        if ($alreadyClaimed) {
            $profile = DB::table('player_profiles')->where('user_id', $user->id)->first();
            return response()->json([
                'success' => true,
                'already_claimed' => true,
                'xp_awarded' => 0,
                'profile' => $profile,
            ]);
        }

        return DB::transaction(function () use ($user, $chestId, $xpReward, $label) {
            $profile = DB::table('player_profiles')->where('user_id', $user->id)->first();
            $newTotalXp = ($profile ? $profile->total_xp : 0) + $xpReward;
            $newLevel = (int) floor($newTotalXp / 200) + 1;

            DB::table('player_profiles')
                ->where('user_id', $user->id)
                ->update([
                    'total_xp' => $newTotalXp,
                    'account_level' => $newLevel,
                    'updated_at' => now(),
                ]);

            DB::table('xp_transactions')->insert([
                'user_id' => $user->id,
                'source_type' => 'treasure_chest',
                'source_id' => $chestId,
                'amount' => $xpReward,
                'balance_after' => $newTotalXp,
                'description' => "Membuka {$label}",
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $updatedProfile = DB::table('player_profiles')->where('user_id', $user->id)->first();
            return response()->json([
                'success' => true,
                'already_claimed' => false,
                'xp_awarded' => $xpReward,
                'profile' => $updatedProfile,
            ]);
        });
    }

    private function getShopCatalog(): array
    {
        return [
            'healing-potion' => ['price' => 50, 'effect' => 'Pulihkan +50 HP saat Boss Battle'],
            'code-shield' => ['price' => 80, 'effect' => 'Perisai penahan 1 serangan Boss (-0 HP)'],
            'logic-badge' => ['price' => 120, 'effect' => 'Lencana Kehormatan Ksatria Logika'],
        ];
    }

    public function shopItems(): JsonResponse
    {
        $user = DB::table('users')->first();
        if (!$user) return response()->json(['message' => 'User not found'], 404);

        $profile = DB::table('player_profiles')->where('user_id', $user->id)->first();
        $spentCoins = abs((int) DB::table('xp_transactions')
            ->where('user_id', $user->id)
            ->where('source_type', 'shop_purchase')
            ->sum('amount'));
        $logicCoins = max(0, ($profile->total_xp ?? 0) - $spentCoins);

        $catalog = $this->getShopCatalog();
        $items = DB::table('items')->get()->map(function ($item) use ($catalog, $user) {
            $meta = $catalog[$item->slug] ?? ['price' => 50, 'effect' => $item->description];
            $inv = DB::table('player_inventory')
                ->where('user_id', $user->id)
                ->where('item_id', $item->id)
                ->first();
            $item->price = $meta['price'];
            $item->effect = $meta['effect'];
            $item->owned = $inv ? (int) $inv->quantity : 0;
            $item->owned_qty = $item->owned;
            $item->stackable = $item->slug === 'healing-potion';
            if (in_array($item->slug, ['logic-badge', 'logic-knight-badge'], true)) {
                $item->description = 'Memberikan +20 Max HP di Boss Battle & lencana kehormatan penjelajah Logic Forest.';
            }
            return $item;
        });

        return response()->json([
            'logic_coins' => $logicCoins,
            'items' => $items,
        ]);
    }

    public function buyItem(Request $request): JsonResponse
    {
        $request->validate(['slug' => 'required|string']);
        $user = DB::table('users')->first();
        if (!$user) return response()->json(['message' => 'User not found'], 404);

        $slug = $request->input('slug');
        $item = DB::table('items')->where('slug', $slug)->first();
        $catalog = $this->getShopCatalog();
        if (!$item || !isset($catalog[$slug])) {
            return response()->json(['success' => false, 'error' => 'Item tidak ditemukan.'], 404);
        }

        $price = $catalog[$slug]['price'];
        $profile = DB::table('player_profiles')->where('user_id', $user->id)->first();
        $spentCoins = abs((int) DB::table('xp_transactions')
            ->where('user_id', $user->id)
            ->where('source_type', 'shop_purchase')
            ->sum('amount'));
        $logicCoins = max(0, ($profile->total_xp ?? 0) - $spentCoins);

        if ($logicCoins < $price) {
            return response()->json(['success' => false, 'error' => 'Logic Coins tidak cukup!'], 400);
        }

        return DB::transaction(function () use ($user, $item, $price, $logicCoins) {
            $existing = DB::table('player_inventory')
                ->where('user_id', $user->id)
                ->where('item_id', $item->id)
                ->first();

            if ($existing) {
                DB::table('player_inventory')->where('id', $existing->id)->increment('quantity', 1, ['updated_at' => now()]);
            } else {
                DB::table('player_inventory')->insert([
                    'user_id' => $user->id,
                    'item_id' => $item->id,
                    'quantity' => 1,
                    'acquired_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            DB::table('xp_transactions')->insert([
                'user_id' => $user->id,
                'source_type' => 'shop_purchase',
                'source_id' => $item->id,
                'amount' => -$price,
                'balance_after' => $logicCoins - $price,
                'description' => "Membeli {$item->name} di Toko Silas",
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json([
                'success' => true,
                'logic_coins' => $logicCoins - $price,
                'message' => "Berhasil membeli {$item->name}!",
            ]);
        });
    }

    public function useItem(Request $request): JsonResponse
    {
        $request->validate(['slug' => 'required|string']);
        $user = DB::table('users')->first();
        if (!$user) return response()->json(['message' => 'User not found'], 404);

        $item = DB::table('items')->where('slug', $request->input('slug'))->first();
        if (!$item) return response()->json(['success' => false, 'error' => 'Item tidak ditemukan'], 404);

        $inv = DB::table('player_inventory')
            ->where('user_id', $user->id)
            ->where('item_id', $item->id)
            ->first();

        if (!$inv || $inv->quantity <= 0) {
            return response()->json(['success' => false, 'error' => 'Stok item habis!'], 400);
        }

        DB::table('player_inventory')->where('id', $inv->id)->decrement('quantity', 1, ['updated_at' => now()]);
        return response()->json(['success' => true, 'remaining' => $inv->quantity - 1]);
    }

    /**
     * Reset seluruh progres pemain untuk New Game
     */
    public function resetProgress(): JsonResponse
    {
        $user = DB::table('users')->first();
        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        DB::transaction(function () use ($user) {
            DB::table('player_profiles')
                ->where('user_id', $user->id)
                ->update([
                    'character_name' => 'Apprentice Coder',
                    'total_xp'       => 0,
                    'account_level'  => 1,
                    'updated_at'     => now(),
                ]);

            DB::table('quest_progress')
                ->where('user_id', $user->id)
                ->where('quest_id', 1)
                ->update([
                    'status'       => 'available',
                    'completed_at' => null,
                    'updated_at'   => now(),
                ]);

            DB::table('quest_progress')
                ->where('user_id', $user->id)
                ->where('quest_id', '!=', 1)
                ->update([
                    'status'       => 'locked',
                    'completed_at' => null,
                    'updated_at'   => now(),
                ]);

            $attemptIds = DB::table('quest_attempts')
                ->where('user_id', $user->id)
                ->pluck('id');

            if ($attemptIds->isNotEmpty()) {
                DB::table('quest_evaluations')->whereIn('quest_attempt_id', $attemptIds)->delete();
            }

            DB::table('quest_attempts')->where('user_id', $user->id)->delete();
            DB::table('xp_transactions')->where('user_id', $user->id)->delete();
            DB::table('player_inventory')->where('user_id', $user->id)->delete();
        });

        return response()->json(['success' => true]);
    }

    /**
     * Update nama karakter di profil pemain
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $request->validate([
            'character_name' => 'required|string|max:40',
        ]);

        $user = DB::table('users')->first();
        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        DB::table('player_profiles')
            ->where('user_id', $user->id)
            ->update([
                'character_name' => trim($request->input('character_name')),
                'updated_at'     => now(),
            ]);

        return response()->json(['success' => true]);
    }
}
