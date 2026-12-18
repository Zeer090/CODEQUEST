<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ContentManagerController extends Controller
{
    /**
     * Tambah Quest baru oleh Content Manager / Admin
     * POST /api/admin/quests
     */
    public function storeQuest(Request $request): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:100',
            'description' => 'nullable|string',
            'quest_type' => 'required|string',
            'xp_reward' => 'required|integer|min:0',
            'is_required' => 'boolean',
            'chapter_slug' => 'nullable|string'
        ]);

        $chapterSlug = $request->input('chapter_slug', 'the-awakening');
        $chapter = DB::table('chapters')->where('slug', $chapterSlug)->first();

        if (!$chapter) {
            return response()->json(['message' => 'Chapter tidak ditemukan'], 404);
        }

        $maxSort = DB::table('quests')->where('chapter_id', $chapter->id)->max('sort_order') ?? 0;

        $slug = Str::slug($request->input('name'));

        $questId = DB::table('quests')->insertGetId([
            'chapter_id' => $chapter->id,
            'name' => $request->input('name'),
            'slug' => $slug,
            'description' => $request->input('description'),
            'quest_type' => $request->input('quest_type'),
            'xp_reward' => $request->input('xp_reward'),
            'is_required' => $request->boolean('is_required', true),
            'sort_order' => $maxSort + 1,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now()
        ]);

        // Catat ke audit_logs sesuai PRD Keamanan & Administrasi
        DB::table('audit_logs')->insert([
            'user_id' => null,
            'action' => 'create_quest',
            'model_type' => 'Quest',
            'model_id' => $questId,
            'new_values' => json_encode($request->all()),
            'ip_address' => $request->ip(),
            'created_at' => now(),
            'updated_at' => now()
        ]);

        $createdQuest = DB::table('quests')->where('id', $questId)->first();

        return response()->json([
            'success' => true,
            'quest' => $createdQuest
        ], 201);
    }
}
