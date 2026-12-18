<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuestController extends Controller
{
    /**
     * Mendapatkan daftar semua quest untuk world & chapter aktif
     * Beserta status progress player dan info prasyarat quest
     */
    public function index(Request $request): JsonResponse
    {
        $chapterSlug = $request->query('chapter', 'the-awakening');
        $user = DB::table('users')->first();

        $chapter = DB::table('chapters')
            ->join('worlds', 'chapters.world_id', '=', 'worlds.id')
            ->where('chapters.slug', $chapterSlug)
            ->select(
                'chapters.id as chapter_id',
                'chapters.name as chapter_name',
                'chapters.description as chapter_desc',
                'worlds.name as world_name',
                'worlds.slug as world_slug'
            )
            ->first();

        if (!$chapter) {
            return response()->json(['message' => 'Chapter not found'], 404);
        }

        $questsQuery = DB::table('quests')
            ->where('quests.chapter_id', $chapter->chapter_id)
            ->where('quests.is_active', true)
            ->orderBy('quests.sort_order');

        if ($user) {
            $questsQuery->leftJoin('quest_progress', function ($join) use ($user) {
                $join->on('quests.id', '=', 'quest_progress.quest_id')
                    ->where('quest_progress.user_id', '=', $user->id);
            })
            ->select(
                'quests.*',
                DB::raw('COALESCE(quest_progress.status, "locked") as progress_status'),
                'quest_progress.completed_at'
            );
        }

        $quests = $questsQuery->get();

        // Ambil info prasyarat untuk tiap quest
        $questIds = $quests->pluck('id')->toArray();
        $prereqs = DB::table('quest_prerequisites')
            ->join('quests', 'quest_prerequisites.required_quest_id', '=', 'quests.id')
            ->whereIn('quest_prerequisites.quest_id', $questIds)
            ->select(
                'quest_prerequisites.quest_id',
                'quests.id as required_id',
                'quests.name as required_name',
                'quests.sort_order as required_order'
            )
            ->get()
            ->groupBy('quest_id');

        $questsWithPrereqs = $quests->map(function ($q) use ($prereqs) {
            $q->prerequisites = $prereqs->get($q->id, []);
            return $q;
        });

        return response()->json([
            'world' => $chapter->world_name,
            'chapter' => $chapter->chapter_name,
            'description' => $chapter->chapter_desc,
            'quests' => $questsWithPrereqs
        ]);
    }

    /**
     * Detail quest tertentu beserta coding challenge, test case, dan prasyarat
     */
    public function show(int $id): JsonResponse
    {
        $quest = DB::table('quests')->where('id', $id)->first();

        if (!$quest) {
            return response()->json(['message' => 'Quest not found'], 404);
        }

        $user = DB::table('users')->first();
        $progress = null;
        if ($user) {
            $progress = DB::table('quest_progress')
                ->where('user_id', $user->id)
                ->where('quest_id', $id)
                ->first();
        }

        $challenge = DB::table('coding_challenges')
            ->where('quest_id', $id)
            ->first();

        $testCases = [];
        if ($challenge) {
            $testCases = DB::table('test_cases')
                ->where('coding_challenge_id', $challenge->id)
                ->where('is_public', true)
                ->get();
        }

        // Cek prasyarat yang belum selesai
        $prereqs = DB::table('quest_prerequisites')
            ->join('quests', 'quest_prerequisites.required_quest_id', '=', 'quests.id')
            ->leftJoin('quest_progress', function ($join) use ($user) {
                $join->on('quests.id', '=', 'quest_progress.quest_id')
                    ->where('quest_progress.user_id', '=', $user ? $user->id : 0);
            })
            ->where('quest_prerequisites.quest_id', $id)
            ->select(
                'quests.id',
                'quests.name',
                'quests.sort_order',
                DB::raw('COALESCE(quest_progress.status, "locked") as status')
            )
            ->get();

        return response()->json([
            'quest' => $quest,
            'progress' => $progress,
            'prerequisites' => $prereqs,
            'challenge' => $challenge,
            'test_cases' => $testCases
        ]);
    }
}
