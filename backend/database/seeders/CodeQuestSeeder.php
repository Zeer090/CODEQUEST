<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class CodeQuestSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Roles Sesuai PRD
        $studentRoleId = DB::table('roles')->insertGetId([
            'name' => 'student',
            'description' => 'Student / Player role',
            'created_at' => now(),
            'updated_at' => now()
        ]);

        DB::table('roles')->insert([
            ['name' => 'content_manager', 'description' => 'Content Manager role', 'created_at' => now(), 'updated_at' => now()],
            ['name' => 'super_admin', 'description' => 'Super Admin role', 'created_at' => now(), 'updated_at' => now()],
        ]);

        // 2. Default Student User & Player Profile
        $userId = DB::table('users')->insertGetId([
            'name' => 'Apprentice Coder',
            'email' => 'player@codequest.dev',
            'password' => Hash::make('password123'),
            'created_at' => now(),
            'updated_at' => now()
        ]);

        DB::table('user_roles')->insert([
            'user_id' => $userId,
            'role_id' => $studentRoleId,
            'created_at' => now(),
            'updated_at' => now()
        ]);

        // 3. Learning Path
        $pathId = DB::table('learning_paths')->insertGetId([
            'name' => 'Web Creator',
            'slug' => 'web-creator',
            'description' => 'Jalur belajar web fundamental dari pemula hingga mahir.',
            'created_at' => now(),
            'updated_at' => now()
        ]);

        // 4. World: Logic Forest
        $worldId = DB::table('worlds')->insertGetId([
            'name' => 'Logic Forest',
            'slug' => 'logic-forest',
            'description' => 'Hutan logika kuno open world yang sistem instruksinya terganggu oleh The Glitch.',
            'map_asset_key' => 'logic_forest_map',
            'background_color' => '#1e3a1e',
            'sort_order' => 1,
            'created_at' => now(),
            'updated_at' => now()
        ]);

        DB::table('player_profiles')->insert([
            'user_id' => $userId,
            'character_name' => 'Apprentice Coder',
            'character_avatar' => 'hero_default',
            'total_xp' => 0,
            'account_level' => 1,
            'current_world_id' => $worldId,
            'created_at' => now(),
            'updated_at' => now()
        ]);

        // 5. Chapter 1: The Awakening
        $chapterId = DB::table('chapters')->insertGetId([
            'world_id' => $worldId,
            'name' => 'The Awakening',
            'slug' => 'the-awakening',
            'description' => 'Memahami algoritma, sequence, dan instruksi dasar.',
            'sort_order' => 1,
            'created_at' => now(),
            'updated_at' => now()
        ]);

        // 6. 12 Quests Open World Sesuai PRD MVP Bab 8
        $quests = [
            [
                'name' => 'The First Contact',
                'slug' => 'the-first-contact',
                'description' => 'Temui Eron the Codekeeper di pusat kuil Logic Forest untuk memulihkan kristal energi desa.',
                'story_context' => 'Eron the Codekeeper menjaga inti energi desa. Aktifkan kristal dengan instruksi variabel awal.',
                'quest_type' => 'story',
                'is_required' => true,
                'sort_order' => 1,
                'xp_reward' => 50,
                'npc_id' => 'eron',
                'prereq_sort' => null, // Quest pembuka tanpa syarat
                'starter_code' => "// Quest #1: The First Contact\nfunction activateCrystal() {\n  // Deklarasikan variabel status lalu kembalikan nilainya\n}\n\nconsole.log(activateCrystal());",
                'expected_output' => 'ONLINE'
            ],
            [
                'name' => 'The Lost Delivery',
                'slug' => 'the-lost-delivery',
                'description' => 'Bantu Milo the Courier menyusun kembali algoritma langkah pengantaran bahan logis.',
                'story_context' => 'Milo kehilangan arah karena susunan jalannya terbalik. Susun algoritma rutenya!',
                'quest_type' => 'side',
                'is_required' => true,
                'sort_order' => 2,
                'xp_reward' => 75,
                'npc_id' => 'milo',
                'prereq_sort' => 1,
                'starter_code' => "// Quest #2: Milo the Courier\nfunction getDeliveryRoute() {\n  const step1 = \"Ambil Paket\";\n  const step2 = \"Kirim ke Gerbang\";\n  return step1 + \" -> \" + step2;\n}\n\nconsole.log(getDeliveryRoute());",
                'expected_output' => 'Ambil Paket -> Kirim ke Gerbang'
            ],
            [
                'name' => 'Ancient Instructions',
                'slug' => 'ancient-instructions',
                'description' => 'Jelajahi monumen batu kuno di dekat reruntuhan hutan barat.',
                'story_context' => 'Prasasti purba menyimpan formula perhitungan kuno.',
                'quest_type' => 'exploration',
                'is_required' => false,
                'sort_order' => 3,
                'xp_reward' => 40,
                'npc_id' => 'eron',
                'prereq_sort' => 2,
                'starter_code' => "// Quest #3: Ancient Instructions\nfunction readRune() {\n  // Kembalikan teks pembuka segel\n}\n\nconsole.log(readRune());",
                'expected_output' => 'ANCIENT_SEAL_UNLOCKED'
            ],
            [
                'name' => 'The Broken Machine',
                'slug' => 'the-broken-machine',
                'description' => 'Bantu Nova the Engineer membetulkan bug urutan pompa pengolah air desa.',
                'story_context' => 'Nova butuh fungsi yang mengalirkan air dengan daya pompa minimal 80%.',
                'quest_type' => 'bug_hunter',
                'is_required' => true,
                'sort_order' => 4,
                'xp_reward' => 100,
                'npc_id' => 'nova',
                'prereq_sort' => 2,
                'starter_code' => "// Quest #4: The Broken Machine\nfunction fixWaterPump() {\n  let pumpPressure = 0;\n  // Periksa apakah pumpPressure >= 80\n}\n\nconsole.log(fixWaterPump());",
                'expected_output' => 'PUMP_STABLE'
            ],
            [
                'name' => 'The Order Matters',
                'slug' => 'the-order-matters',
                'description' => 'Selesaikan tantangan urutan eksekusi statement tanpa bantuan visual.',
                'story_context' => 'Urutan eksekusi statement menentukan hasil akhir perhitungan.',
                'quest_type' => 'challenge',
                'is_required' => true,
                'sort_order' => 5,
                'xp_reward' => 120,
                'npc_id' => 'eron',
                'prereq_sort' => 4,
                'starter_code' => "// Quest #5: The Order Matters\nfunction calculateSequence() {\n  let x = 10;\n  // Kalikan x dengan 2 lalu tambahkan 5, kemudian kembalikan x\n}\n\nconsole.log(calculateSequence());",
                'expected_output' => '25'
            ],
            [
                'name' => "The Merchant's Problem",
                'slug' => 'the-merchants-problem',
                'description' => 'Rancang fungsi perhitungan koin pedagang Silas agar transaksi kembali otomatis.',
                'story_context' => 'Silas the Merchant kehilangan kalkulator otomatisnya. Buat fungsi hitung total koin belanja.',
                'quest_type' => 'creation',
                'is_required' => false,
                'sort_order' => 6,
                'xp_reward' => 80,
                'npc_id' => 'silas',
                'prereq_sort' => 4,
                'starter_code' => "// Quest #6: The Merchant's Problem\nfunction calculateTotalCoins(price, quantity) {\n  // Hitung total lalu kembalikan \"TOTAL_COINS: \" + total\n}\n\nconsole.log(calculateTotalCoins(15, 4));",
                'expected_output' => 'TOTAL_COINS: 60'
            ],
            [
                'name' => 'The Hidden Algorithm',
                'slug' => 'the-hidden-algorithm',
                'description' => 'Cari jejak pola tersembunyi monster The Glitch di semak utara.',
                'story_context' => 'Jejak langkah monster glitch kelipatan 3.',
                'quest_type' => 'exploration',
                'is_required' => false,
                'sort_order' => 7,
                'xp_reward' => 45,
                'npc_id' => 'milo',
                'prereq_sort' => 5,
                'starter_code' => "// Quest #7: The Hidden Algorithm\nfunction trackGlitchSteps() {\n  // Kembalikan teks konfirmasi koordinat\n}\n\nconsole.log(trackGlitchSteps());",
                'expected_output' => 'TRACKING_COORDINATES_CONFIRMED'
            ],
            [
                'name' => 'The Forest Repair',
                'slug' => 'the-forest-repair',
                'description' => 'Bantu Lyra the Botanist menumbuhkan kembali flora suci dengan script perbaikan.',
                'story_context' => 'Lyra membutuhkan script pemulihan klorofil agar bibit pohon logika dapat mekar.',
                'quest_type' => 'creation',
                'is_required' => true,
                'sort_order' => 8,
                'xp_reward' => 150,
                'npc_id' => 'lyra',
                'prereq_sort' => 5,
                'starter_code' => "// Quest #8: The Forest Repair\nfunction growLogicTree() {\n  const waterLevel = 100;\n  const sunlight = 0;\n  // Gunakan if dengan operator && untuk mengecek keduanya === 100\n}\n\nconsole.log(growLogicTree());",
                'expected_output' => 'TREE_BLOOMING'
            ],
            [
                'name' => 'The Forgotten Path',
                'slug' => 'the-forgotten-path',
                'description' => 'Perbaiki jembatan koordinat yang rusak di seberang rawa.',
                'story_context' => 'Jembatan koordinat membutuhkan nilai boolean penyeimbang.',
                'quest_type' => 'bug_hunter',
                'is_required' => false,
                'sort_order' => 9,
                'xp_reward' => 90,
                'npc_id' => 'nova',
                'prereq_sort' => 8,
                'starter_code' => "// Quest #9: The Forgotten Path\nfunction bridgeStatus() {\n  const isBridgeStable = false;\n  // Kembalikan \"BRIDGE_CROSSABLE\" jika stabil, atau \"BRIDGE_BROKEN\"\n}\n\nconsole.log(bridgeStatus());",
                'expected_output' => 'BRIDGE_CROSSABLE'
            ],
            [
                'name' => 'The Logic Trial',
                'slug' => 'the-logic-trial',
                'description' => 'Uji ketahanan gerbang kuil logika tertinggi.',
                'story_context' => 'Kuil membuka gerbang hanya jika kamu menguji 2 input kunci secara bersamaan.',
                'quest_type' => 'challenge',
                'is_required' => true,
                'sort_order' => 10,
                'xp_reward' => 160,
                'npc_id' => 'eron',
                'prereq_sort' => 8,
                'starter_code' => "// Quest #10: The Logic Trial\nfunction trialGate(keyA, keyB) {\n  // Kembalikan \"TRIAL_PASSED\" hanya jika keyA dan keyB bernilai true\n}\n\nconsole.log(trialGate(true, false));",
                'expected_output' => 'TRIAL_PASSED'
            ],
            [
                'name' => 'The First Glitch',
                'slug' => 'the-first-glitch',
                'description' => 'Kalahkan The Glitch Sovereign di sarang reruntuhan tenggara!',
                'story_context' => 'Boss Glitch membalikkan hasil program. Rancang script pembalik penangkal!',
                'quest_type' => 'boss',
                'is_required' => true,
                'sort_order' => 11,
                'xp_reward' => 250,
                'npc_id' => 'boss_glitch',
                'prereq_sort' => 10,
                'starter_code' => "// Quest #11: The First Glitch (BOSS)\nfunction cleanseGlitch(corruptedSignal) {\n  // Jika corruptedSignal === \"GLITCH_ACTIVE\", kembalikan \"SYSTEM_PURIFIED\"\n}\n\nconsole.log(cleanseGlitch(\"\"));",
                'expected_output' => 'SYSTEM_PURIFIED'
            ],
            [
                'name' => "The Codekeeper's Test",
                'slug' => 'the-codekeepers-test',
                'description' => 'Ujian akhir pembuktian kompetensi Chapter 1 bersama Eron the Codekeeper.',
                'story_context' => 'Eron mengevaluasi apakah seluruh konsep algoritma, sequence, dan variabel telah kamu kuasai.',
                'quest_type' => 'mastery',
                'is_required' => true,
                'sort_order' => 12,
                'xp_reward' => 300,
                'npc_id' => 'eron',
                'prereq_sort' => 11,
                'starter_code' => "// Quest #12: The Codekeeper's Test\nfunction masterEvaluation() {\n  const sequenceMastered = true;\n  const variableMastered = false;\n  // Kembalikan \"CHAPTER_1_COMPLETE\" jika keduanya bernilai true\n}\n\nconsole.log(masterEvaluation());",
                'expected_output' => 'CHAPTER_1_COMPLETE'
            ]
        ];

        $insertedQuestMap = [];

        foreach ($quests as $index => $q) {
            $questId = DB::table('quests')->insertGetId([
                'chapter_id' => $chapterId,
                'name' => $q['name'],
                'slug' => $q['slug'],
                'description' => $q['description'],
                'story_context' => $q['story_context'],
                'quest_type' => $q['quest_type'],
                'is_required' => $q['is_required'],
                'sort_order' => $q['sort_order'],
                'xp_reward' => $q['xp_reward'],
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $insertedQuestMap[$q['sort_order']] = $questId;

            // Status awal: Quest 1 terbuka (available), sisanya terkunci (locked)
            DB::table('quest_progress')->insert([
                'user_id' => $userId,
                'quest_id' => $questId,
                'status' => ($index === 0) ? 'available' : 'locked',
                'started_at' => ($index === 0) ? now() : null,
                'completed_at' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // Coding challenge & test case
            $challengeId = DB::table('coding_challenges')->insertGetId([
                'quest_id' => $questId,
                'title' => $q['name'],
                'description' => $q['description'],
                'starter_code' => $q['starter_code'],
                'language' => 'javascript',
                'version' => 1,
                'time_limit_ms' => 3000,
                'memory_limit_mb' => 64,
                'created_at' => now(),
                'updated_at' => now()
            ]);

            DB::table('test_cases')->insert([
                [
                    'coding_challenge_id' => $challengeId,
                    'input' => null,
                    'expected_output' => $q['expected_output'],
                    'is_public' => true,
                    'weight' => 1.0,
                    'sort_order' => 1,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            ]);
        }

        // 7. Simpan Relasi Prasyarat Quest (Tabel quest_prerequisites)
        foreach ($quests as $q) {
            if ($q['prereq_sort'] !== null && isset($insertedQuestMap[$q['prereq_sort']])) {
                DB::table('quest_prerequisites')->insert([
                    'quest_id' => $insertedQuestMap[$q['sort_order']],
                    'required_quest_id' => $insertedQuestMap[$q['prereq_sort']],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }
}
