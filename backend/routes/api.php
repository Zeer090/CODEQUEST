<?php

use App\Http\Controllers\Api\CodeLabController;
use App\Http\Controllers\Api\ContentManagerController;
use App\Http\Controllers\Api\PlayerController;
use App\Http\Controllers\Api\QuestController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| CODEQUEST API Routes
|--------------------------------------------------------------------------
*/

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'service' => 'CODEQUEST API Engine',
        'version' => '1.0.0',
        'time' => now()->toIso8601String()
    ]);
});

// Player Profile & Progress Stats
Route::get('/player/profile', [PlayerController::class, 'profile']);
Route::post('/player/reset', [PlayerController::class, 'resetProgress']);
Route::post('/player/update-profile', [PlayerController::class, 'updateProfile']);
Route::post('/player/claim-chest', [PlayerController::class, 'claimChest']);
Route::get('/shop/items', [PlayerController::class, 'shopItems']);
Route::post('/shop/buy', [PlayerController::class, 'buyItem']);
Route::post('/shop/use', [PlayerController::class, 'useItem']);

// Quest Routes
Route::get('/quests', [QuestController::class, 'index']);
Route::get('/quests/{id}', [QuestController::class, 'show'])->whereNumber('id');

// Code Lab Execution & Solution Submission Routes
Route::post('/code-lab/run', [CodeLabController::class, 'run']);
Route::post('/code-lab/submit', [CodeLabController::class, 'submit']);

// Puzzle (non-code) Quest Completion — langsung grant XP tanpa sandbox
Route::post('/code-lab/puzzle-complete', [CodeLabController::class, 'puzzleComplete']);

// Admin Content Manager Routes
Route::post('/admin/quests', [ContentManagerController::class, 'storeQuest']);
