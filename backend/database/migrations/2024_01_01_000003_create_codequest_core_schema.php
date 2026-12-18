<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        // 1. Roles
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('description')->nullable();
            $table->timestamps();
        });

        // 2. User Roles Pivot
        Schema::create('user_roles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('role_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
        });

        // 3. Player Profiles
        Schema::create('player_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('character_name');
            $table->string('character_avatar')->nullable();
            $table->unsignedInteger('total_xp')->default(0);
            $table->unsignedInteger('account_level')->default(1);
            $table->unsignedBigInteger('current_world_id')->nullable();
            $table->timestamps();
        });

        // 4. Learning Paths & Worlds
        Schema::create('learning_paths', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('icon_url')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('levels', function (Blueprint $table) {
            $table->id();
            $table->foreignId('learning_path_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->integer('sort_order')->default(0);
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('worlds', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('map_asset_key')->nullable();
            $table->string('background_color')->default('#000000');
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('chapters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('world_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->text('description')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 5. Quests & Steps
        Schema::create('quests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('chapter_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->text('description')->nullable();
            $table->text('story_context')->nullable();
            $table->enum('quest_type', [
                'story', 'side', 'exploration', 'bug_hunter', 'creation', 'challenge', 'boss', 'daily', 'mastery'
            ])->default('story');
            $table->boolean('is_required')->default(true);
            $table->integer('sort_order')->default(0);
            $table->unsignedInteger('xp_reward')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('quest_prerequisites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quest_id')->constrained('quests')->cascadeOnDelete();
            $table->foreignId('required_quest_id')->constrained('quests')->cascadeOnDelete();
            $table->timestamps();
        });

        Schema::create('quest_steps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quest_id')->constrained('quests')->cascadeOnDelete();
            $table->integer('step_number');
            $table->enum('step_type', ['dialog', 'learning', 'puzzle', 'code_lab', 'evaluation']);
            $table->string('title');
            $table->longText('content')->nullable();
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        // 6. Skills & Mastery
        Schema::create('skills', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('category')->default('core');
            $table->timestamps();
        });

        Schema::create('quest_skills', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quest_id')->constrained('quests')->cascadeOnDelete();
            $table->foreignId('skill_id')->constrained('skills')->cascadeOnDelete();
            $table->timestamps();
        });

        Schema::create('skill_mastery', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('skill_id')->constrained()->cascadeOnDelete();
            $table->enum('mastery_level', ['needs_practice', 'developing', 'proficient', 'mastered'])->default('needs_practice');
            $table->timestamp('earned_at')->nullable();
            $table->timestamps();
        });

        // 7. Coding Challenges & Test Cases
        Schema::create('coding_challenges', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quest_id')->constrained('quests')->cascadeOnDelete();
            $table->string('title');
            $table->longText('description');
            $table->longText('starter_code')->nullable();
            $table->string('language')->default('javascript');
            $table->unsignedInteger('version')->default(1);
            $table->unsignedInteger('time_limit_ms')->default(5000);
            $table->unsignedInteger('memory_limit_mb')->default(64);
            $table->timestamps();
        });

        Schema::create('test_cases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('coding_challenge_id')->constrained()->cascadeOnDelete();
            $table->text('input')->nullable();
            $table->text('expected_output');
            $table->boolean('is_public')->default(true);
            $table->decimal('weight', 5, 2)->default(1.00);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });

        // 8. Progress, Attempts & Evaluation
        Schema::create('quest_progress', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('quest_id')->constrained('quests')->cascadeOnDelete();
            $table->enum('status', ['locked', 'available', 'in_progress', 'completed', 'mastered'])->default('locked');
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('quest_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('quest_id')->constrained('quests')->cascadeOnDelete();
            $table->foreignId('coding_challenge_id')->nullable()->constrained()->nullOnDelete();
            $table->integer('attempt_number');
            $table->longText('submitted_code')->nullable();
            $table->decimal('score', 5, 2)->nullable();
            $table->decimal('correctness_score', 5, 2)->nullable();
            $table->decimal('concept_score', 5, 2)->nullable();
            $table->decimal('test_case_score', 5, 2)->nullable();
            $table->decimal('explanation_score', 5, 2)->nullable();
            $table->unsignedInteger('hints_used')->default(0);
            $table->unsignedInteger('time_spent_seconds')->nullable();
            $table->enum('status', ['running', 'completed', 'error'])->default('running');
            $table->timestamps();
        });

        Schema::create('quest_evaluations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quest_attempt_id')->unique()->constrained()->cascadeOnDelete();
            $table->decimal('overall_score', 5, 2);
            $table->enum('mastery_level', ['needs_practice', 'developing', 'proficient', 'mastered']);
            $table->longText('feedback')->nullable();
            $table->json('test_results')->nullable();
            $table->unsignedInteger('challenge_version');
            $table->timestamp('evaluated_at')->useCurrent();
            $table->timestamps();
        });

        // 9. Economy & Inventory
        Schema::create('xp_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('source_type');
            $table->unsignedBigInteger('source_id')->nullable();
            $table->integer('amount');
            $table->integer('balance_after');
            $table->string('description')->nullable();
            $table->timestamps();
        });

        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->enum('item_type', ['cosmetic', 'consumable', 'badge'])->default('badge');
            $table->enum('rarity', ['common', 'rare', 'epic', 'legendary'])->default('common');
            $table->string('icon_url')->nullable();
            $table->timestamps();
        });

        Schema::create('player_inventory', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('quantity')->default(1);
            $table->timestamp('acquired_at')->useCurrent();
            $table->timestamps();
        });

        // 10. Audit Logs
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action');
            $table->string('model_type')->nullable();
            $table->unsignedBigInteger('model_id')->nullable();
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->string('ip_address')->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('player_inventory');
        Schema::dropIfExists('items');
        Schema::dropIfExists('xp_transactions');
        Schema::dropIfExists('quest_evaluations');
        Schema::dropIfExists('quest_attempts');
        Schema::dropIfExists('quest_progress');
        Schema::dropIfExists('test_cases');
        Schema::dropIfExists('coding_challenges');
        Schema::dropIfExists('skill_mastery');
        Schema::dropIfExists('quest_skills');
        Schema::dropIfExists('skills');
        Schema::dropIfExists('quest_steps');
        Schema::dropIfExists('quest_prerequisites');
        Schema::dropIfExists('quests');
        Schema::dropIfExists('chapters');
        Schema::dropIfExists('worlds');
        Schema::dropIfExists('levels');
        Schema::dropIfExists('learning_paths');
        Schema::dropIfExists('player_profiles');
        Schema::dropIfExists('user_roles');
        Schema::dropIfExists('roles');
    }
};
