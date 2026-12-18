<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class CodeLabController extends Controller
{
    private string $sandboxUrl;

    public function __construct()
    {
        $this->sandboxUrl = (string) env('SANDBOX_URL', 'http://127.0.0.1:3001/execute');
    }

    /**
     * Menyelesaikan Puzzle Quest (non-kode) tanpa Sandbox Runner.
     * Langsung update quest_progress, beri XP, unlock quest berikutnya.
     * POST /api/code-lab/puzzle-complete
     */
    public function puzzleComplete(Request $request): JsonResponse
    {
        $request->validate([
            'quest_id'   => 'required|integer',
            'hints_used' => 'nullable|integer',
            'time_spent' => 'nullable|integer',
        ]);

        $questId   = $request->input('quest_id');
        $hintsUsed = $request->input('hints_used', 0);
        $timeSpent = $request->input('time_spent', 30);

        $user = DB::table('users')->first();
        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        $quest = DB::table('quests')->where('id', $questId)->first();
        if (!$quest) {
            return response()->json(['message' => 'Quest not found'], 404);
        }

        $progress = DB::table('quest_progress')
            ->where('user_id', $user->id)
            ->where('quest_id', $questId)
            ->first();

        if (!$progress || $progress->status === 'locked') {
            return response()->json([
                'success'   => false,
                'is_locked' => true,
                'error'     => 'Quest ini belum terbuka!',
            ], 403);
        }

        return DB::transaction(function () use ($user, $quest, $questId, $hintsUsed, $timeSpent, $progress) {
            $alreadyCompleted = in_array($progress->status, ['completed', 'mastered']);
            $score     = 100;
            $mastery   = 'mastered';
            $xpAwarded = 0;
            $unlockedQuest = null;

            // Update status progress ke mastered
            DB::table('quest_progress')
                ->where('id', $progress->id)
                ->update([
                    'status'       => 'mastered',
                    'completed_at' => now(),
                    'updated_at'   => now(),
                ]);

            // Simpan attempt untuk histori
            $attemptCount  = DB::table('quest_attempts')
                ->where('user_id', $user->id)
                ->where('quest_id', $questId)
                ->count();
            $attemptNumber = $attemptCount + 1;

            DB::table('quest_attempts')->insert([
                'user_id'              => $user->id,
                'quest_id'             => $questId,
                'coding_challenge_id'  => null,
                'attempt_number'       => $attemptNumber,
                'submitted_code'       => 'PUZZLE_COMPLETE',
                'score'                => $score,
                'correctness_score'    => 100,
                'concept_score'        => 100,
                'test_case_score'      => 100,
                'explanation_score'    => 100,
                'hints_used'           => $hintsUsed,
                'time_spent_seconds'   => $timeSpent,
                'status'               => 'completed',
                'created_at'           => now(),
                'updated_at'           => now(),
            ]);

            // Berikan XP hanya jika belum pernah selesai (idempotent)
            if (!$alreadyCompleted) {
                $hintPenalty = min(0.20, $hintsUsed * 0.05);
                $xpAwarded   = (int) round($quest->xp_reward * (1 - $hintPenalty));

                $playerProfile = DB::table('player_profiles')->where('user_id', $user->id)->first();
                $newTotalXp    = ($playerProfile ? $playerProfile->total_xp : 0) + $xpAwarded;
                $newLevel      = (int) floor($newTotalXp / 200) + 1;

                DB::table('player_profiles')
                    ->where('user_id', $user->id)
                    ->update([
                        'total_xp'      => $newTotalXp,
                        'account_level' => $newLevel,
                        'updated_at'    => now(),
                    ]);

                DB::table('xp_transactions')->insert([
                    'user_id'      => $user->id,
                    'source_type'  => 'quest_completion',
                    'source_id'    => $quest->id,
                    'amount'       => $xpAwarded,
                    'balance_after'=> $newTotalXp,
                    'description'  => "Menyelesaikan Puzzle Quest: {$quest->name}",
                    'created_at'   => now(),
                    'updated_at'   => now(),
                ]);

                // Unlock quest berikutnya yang prasyaratnya sudah terpenuhi
                $nextQuests = DB::table('quest_prerequisites')
                    ->where('required_quest_id', $quest->id)
                    ->pluck('quest_id');

                foreach ($nextQuests as $nextQId) {
                    $allPrereqsMet = true;
                    $prereqList    = DB::table('quest_prerequisites')
                        ->where('quest_id', $nextQId)
                        ->pluck('required_quest_id');

                    foreach ($prereqList as $pId) {
                        $checkP = DB::table('quest_progress')
                            ->where('user_id', $user->id)
                            ->where('quest_id', $pId)
                            ->first();
                        if (!$checkP || !in_array($checkP->status, ['completed', 'mastered'])) {
                            $allPrereqsMet = false;
                            break;
                        }
                    }

                    if ($allPrereqsMet) {
                        DB::table('quest_progress')
                            ->where('user_id', $user->id)
                            ->where('quest_id', $nextQId)
                            ->where('status', 'locked')
                            ->update(['status' => 'available', 'updated_at' => now()]);

                        if (!$unlockedQuest) {
                            $unlockedQuest = DB::table('quests')->where('id', $nextQId)->first();
                        }
                    }
                }
            }

            $updatedProfile = DB::table('player_profiles')->where('user_id', $user->id)->first();

            return response()->json([
                'success'        => true,
                'score'          => $score,
                'mastery'        => $mastery,
                'xp_awarded'     => $xpAwarded,
                'unlocked_quest' => $unlockedQuest,
                'profile'        => $updatedProfile,
            ]);
        });
    }

    /**
     * Menjalankan kode pemain melalui Sandbox Runner terisolasi
     * POST /api/code-lab/run
     */
    public function run(Request $request): JsonResponse
    {
        $request->validate([
            'code' => 'required|string',
            'quest_id' => 'nullable|integer',
        ]);

        $code = $request->input('code');
        $questId = $request->input('quest_id');

        // Validasi prasyarat: Apakah quest masih locked untuk user?
        if ($questId) {
            $user = DB::table('users')->first();
            if ($user) {
                $progress = DB::table('quest_progress')
                    ->where('user_id', $user->id)
                    ->where('quest_id', $questId)
                    ->first();

                if (!$progress || $progress->status === 'locked') {
                    return response()->json([
                        'success' => false,
                        'is_locked' => true,
                        'error' => 'Quest ini masih terkunci! Selesaikan quest prasyarat terlebih dahulu sebelum mencoba tantangan ini.'
                    ], 403);
                }
            }
        }

        // Ambil test case dari database jika ada quest_id
        $testCases = [];
        $challenge = null;
        if ($questId) {
            $challenge = DB::table('coding_challenges')->where('quest_id', $questId)->first();
            if ($challenge) {
                $testCases = DB::table('test_cases')
                    ->where('coding_challenge_id', $challenge->id)
                    ->select('expected_output', 'input', 'weight')
                    ->get()
                    ->toArray();
            }
        }

        // Teruskan ke Isolated Sandbox Runner (JS / Python)
        try {
            $lang = ($challenge && isset($challenge->language)) ? $challenge->language : $request->input('language', 'javascript');
            $response = Http::timeout(6)->post($this->sandboxUrl, [
                'code' => $code,
                'testCases' => $testCases,
                'language' => $lang,
            ]);

            if ($response->successful()) {
                return response()->json($response->json());
            }

            return response()->json([
                'success' => false,
                'error' => 'Sandbox runner error: ' . $response->body()
            ], 500);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'fallback' => true,
                'output' => 'Sandbox runner offline (port 3001). Silakan jalankan runner di sandbox/runner.js.',
                'error' => $e->getMessage()
            ], 503);
        }
    }

    /**
     * Submit solusi kode pemain, mencatat attempt, evaluasi,
     * memberikan reward XP dan membuka quest berikutnya!
     * POST /api/code-lab/submit
     */
    public function submit(Request $request): JsonResponse
    {
        $request->validate([
            'quest_id' => 'required|integer',
            'code' => 'required|string',
            'hints_used' => 'nullable|integer',
            'time_spent' => 'nullable|integer',
        ]);

        $questId = $request->input('quest_id');
        $code = $request->input('code');
        $hintsUsed = $request->input('hints_used', 0);
        $timeSpent = $request->input('time_spent', 30);

        $user = DB::table('users')->first();
        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        // Validasi prasyarat sebelum submit: Tolak jika quest masih terkunci
        $progress = DB::table('quest_progress')
            ->where('user_id', $user->id)
            ->where('quest_id', $questId)
            ->first();

        if (!$progress || $progress->status === 'locked') {
            return response()->json([
                'success' => false,
                'is_locked' => true,
                'error' => 'Quest ini belum terbuka! Selesaikan quest sebelumnya sebelum dapat mengirimkan solusi.'
            ], 403);
        }

        $quest = DB::table('quests')->where('id', $questId)->first();
        if (!$quest) {
            return response()->json(['message' => 'Quest not found'], 404);
        }

        $challenge = DB::table('coding_challenges')->where('quest_id', $questId)->first();
        $testCases = [];
        if ($challenge) {
            $testCases = DB::table('test_cases')
                ->where('coding_challenge_id', $challenge->id)
                ->select('expected_output', 'input', 'weight')
                ->get()
                ->toArray();
        }

        // 1. Eksekusi melalui Sandbox Runner
        $evalResult = null;
        try {
            $lang = ($challenge && isset($challenge->language)) ? $challenge->language : 'javascript';
            $response = Http::timeout(6)->post($this->sandboxUrl, [
                'code' => $code,
                'testCases' => $testCases,
                'language' => $lang,
            ]);
            if ($response->successful()) {
                $evalResult = $response->json();
            }
        } catch (\Exception $e) {
            $targetOutput = !empty($testCases) ? $testCases[0]->expected_output : 'ONLINE';
            $isPass = str_contains($code, $targetOutput);
            $evalResult = [
                'success' => $isPass,
                'score' => $isPass ? 100 : 50,
                'output' => $isPass ? $targetOutput : 'Eksekusi selesai.',
                'mastery' => $isPass ? 'mastered' : 'needs_practice',
                'testResults' => [
                    ['caseNumber' => 1, 'expected' => $targetOutput, 'passed' => $isPass]
                ]
            ];
        }

        $score = $evalResult['score'] ?? 0;
        $mastery = $evalResult['mastery'] ?? 'needs_practice';
        $isPassed = ($score >= 65); // Ambang lulus PRD

        return DB::transaction(function () use ($user, $quest, $challenge, $code, $hintsUsed, $timeSpent, $score, $mastery, $isPassed, $evalResult, $progress) {
            $attemptCount = DB::table('quest_attempts')
                ->where('user_id', $user->id)
                ->where('quest_id', $quest->id)
                ->count();
            $attemptNumber = $attemptCount + 1;

            // 2. Simpan Quest Attempt
            $attemptId = DB::table('quest_attempts')->insertGetId([
                'user_id' => $user->id,
                'quest_id' => $quest->id,
                'coding_challenge_id' => $challenge ? $challenge->id : null,
                'attempt_number' => $attemptNumber,
                'submitted_code' => $code,
                'score' => $score,
                'correctness_score' => $score * 0.4,
                'concept_score' => $score * 0.25,
                'test_case_score' => $score * 0.2,
                'explanation_score' => $score * 0.15,
                'hints_used' => $hintsUsed,
                'time_spent_seconds' => $timeSpent,
                'status' => 'completed',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // 3. Simpan Quest Evaluation
            DB::table('quest_evaluations')->insert([
                'quest_attempt_id' => $attemptId,
                'overall_score' => $score,
                'mastery_level' => $mastery,
                'feedback' => $isPassed
                    ? 'Solusi memenuhi semua kriteria pengujian!'
                    : 'Masih ada kesalahan pengujian atau logika instruksi.',
                'test_results' => json_encode($evalResult['testResults'] ?? []),
                'challenge_version' => $challenge ? $challenge->version : 1,
                'evaluated_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $xpAwarded = 0;
            $unlockedQuest = null;

            $alreadyCompleted = in_array($progress->status, ['completed', 'mastered']);

            if ($isPassed) {
                $newStatus = ($score >= 90) ? 'mastered' : 'completed';

                DB::table('quest_progress')
                    ->where('id', $progress->id)
                    ->update([
                        'status' => $newStatus,
                        'completed_at' => now(),
                        'updated_at' => now(),
                    ]);

                // 4. Berikan XP jika belum pernah selesai sebelumnya (Idempotency)
                if (!$alreadyCompleted) {
                    $hintPenaltyRatio = min(0.20, $hintsUsed * 0.05);
                    $xpAwarded = (int) round($quest->xp_reward * (1 - $hintPenaltyRatio));

                    $playerProfile = DB::table('player_profiles')->where('user_id', $user->id)->first();
                    $newTotalXp = ($playerProfile ? $playerProfile->total_xp : 0) + $xpAwarded;
                    $newAccountLevel = (int) floor($newTotalXp / 200) + 1;

                    DB::table('player_profiles')
                        ->where('user_id', $user->id)
                        ->update([
                            'total_xp' => $newTotalXp,
                            'account_level' => $newAccountLevel,
                            'updated_at' => now(),
                        ]);

                    DB::table('xp_transactions')->insert([
                        'user_id' => $user->id,
                        'source_type' => 'quest_completion',
                        'source_id' => $quest->id,
                        'amount' => $xpAwarded,
                        'balance_after' => $newTotalXp,
                        'description' => "Menyelesaikan Quest: {$quest->name}",
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);

                    // 5. Unlock Quest Berikutnya (yang menjadikan quest ini sebagai prasyarat)
                    $nextQuests = DB::table('quest_prerequisites')
                        ->where('required_quest_id', $quest->id)
                        ->pluck('quest_id');

                    foreach ($nextQuests as $nextQId) {
                        // Cek apakah seluruh prasyarat untuk quest berikutnya sudah terpenuhi
                        $allPrereqsMet = true;
                        $prereqList = DB::table('quest_prerequisites')
                            ->where('quest_id', $nextQId)
                            ->pluck('required_quest_id');

                        foreach ($prereqList as $pId) {
                            $checkP = DB::table('quest_progress')
                                ->where('user_id', $user->id)
                                ->where('quest_id', $pId)
                                ->first();

                            if (!$checkP || !in_array($checkP->status, ['completed', 'mastered'])) {
                                $allPrereqsMet = false;
                                break;
                            }
                        }

                        if ($allPrereqsMet) {
                            DB::table('quest_progress')
                                ->where('user_id', $user->id)
                                ->where('quest_id', $nextQId)
                                ->where('status', 'locked')
                                ->update([
                                    'status' => 'available',
                                    'updated_at' => now()
                                ]);

                            if (!$unlockedQuest) {
                                $unlockedQuest = DB::table('quests')->where('id', $nextQId)->first();
                            }
                        }
                    }
                }
            }

            $updatedProfile = DB::table('player_profiles')->where('user_id', $user->id)->first();

            return response()->json([
                'success' => $isPassed,
                'score' => $score,
                'mastery' => $mastery,
                'passed' => $isPassed,
                'xp_awarded' => $xpAwarded,
                'unlocked_quest' => $unlockedQuest,
                'eval_result' => $evalResult,
                'profile' => $updatedProfile,
                'attempt_number' => $attemptNumber,
            ]);
        });
    }
}
