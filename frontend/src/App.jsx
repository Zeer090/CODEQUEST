import React, { useState, useEffect, useRef } from 'react';
import GameCanvas from './components/game/GameCanvas';
import VirtualDpad from './components/game/VirtualDpad';
import Minimap from './components/game/Minimap';
import QuestTracker from './components/game/QuestTracker';
import DialogBox from './components/game/DialogBox';
import TitleScreen from './components/game/TitleScreen';
import StoryCutsceneModal from './components/game/StoryCutsceneModal';
import PauseMenu from './components/game/PauseMenu';
import GameHUD from './components/game/GameHUD';
import CodeMirrorEditor from './components/codelab/CodeMirrorEditor';
import VisualSequencePuzzle from './components/puzzle/VisualSequencePuzzle';
import CodeMazePuzzle from './components/puzzle/CodeMazePuzzle';
import ParsonsCodePuzzle from './components/puzzle/ParsonsCodePuzzle';
import BossBattleView from './components/boss/BossBattleView';
import ShopModal from './components/shop/ShopModal';
import HintAccordion from './components/codelab/HintAccordion';
import CharacterCreationModal from './components/auth/CharacterCreationModal';
import AdminContentManager from './components/admin/AdminContentManager';
import QuestJournalView from './components/quest/QuestJournalView';
import { questService } from './services/api';
import { sfx } from './utils/soundEngine';
import { translateErrorMessage } from './utils/errorTranslator';
import { eventBridge } from './game/events/EventBridge';
import { GAME_CONFIG } from './game/config/gameConfig';
import { getQuestGuide } from './data/questGuides';
import {
  BOSS_STORY_CUTSCENES,
  CHAPTER_STORY_CUTSCENES,
  getChapter1Opening,
  PRE_BOSS_STORY_CUTSCENES,
} from './data/storyCutscenes';

export default function App() {
  const [activeTab, setActiveTab] = useState('world');
  const [codeLabPanel, setCodeLabPanel] = useState('guide');
  const [currentMapScene, setCurrentMapScene] = useState('LogicForestScene');
  const [activeDialog, setActiveDialog] = useState(null);
  const [activeInspection, setActiveInspection] = useState(null);
  const [currentArea, setCurrentArea] = useState(GAME_CONFIG.AREAS[0]);
  const [areaToast, setAreaToast] = useState(null);
  const [cutsceneState, setCutsceneState] = useState({ active: false, caption: '' });
  const [activeStoryCutscene, setActiveStoryCutscene] = useState(null);
  const [mapTransition, setMapTransition] = useState({ active: false, label: '' });
  const [isPaused, setIsPaused] = useState(false);
  const [quests, setQuests] = useState([]);
  const [trackedQuest, setTrackedQuest] = useState(null);
  const [currentQuest, setCurrentQuest] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState('');
  const [output, setOutput] = useState('');
  const [evaluation, setEvaluation] = useState(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);
  const [loadingQuests, setLoadingQuests] = useState(true);

  // Keep a ref to quests so event listeners never suffer from stale closures
  const questsRef = useRef(quests);
  useEffect(() => {
    questsRef.current = quests;
  }, [quests]);

  // Audio state
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [volumeLevel, setVolumeLevel] = useState(85);

  // Title Screen & Character creation modal (keep in-game across browser refresh in same tab)
  const [showTitleScreen, setShowTitleScreen] = useState(
    () => sessionStorage.getItem('codequest_in_game') !== 'true'
  );
  const [showCreationModal, setShowCreationModal] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissPortraitWarn, setDismissPortraitWarn] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsPortraitMobile(w < 900 && h > w);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  const tryLockLandscape = () => {
    try {
      if (window.screen?.orientation?.lock) {
        window.screen.orientation.lock('landscape').catch(() => {});
      }
    } catch {
      // ignore on unsupported browsers
    }
  };

  // Player state
  const [playerProfile, setPlayerProfile] = useState({
    character_name: 'Apprentice Coder',
    account_level: 1,
    total_xp: 0,
  });
  const [playerStats, setPlayerStats] = useState({
    completed_quests: 0,
    total_quests: 18,
  });
  const [logicCoins, setLogicCoins] = useState(0);
  const [inventory, setInventory] = useState([]);
  const [showShopModal, setShowShopModal] = useState(false);
  const [questCelebration, setQuestCelebration] = useState(null);

  useEffect(() => {
    const hasCreated = localStorage.getItem('codequest_character_created');
    if (!hasCreated) {
      setShowCreationModal(true);
    }
  }, []);

  // Broadcast modal / non-world tab state to Phaser to freeze movement & release keyboard for CodeMirror
  useEffect(() => {
    if (activeTab !== 'world' || activeDialog || activeInspection || isPaused || showCreationModal || showShopModal || questCelebration) {
      eventBridge.emit('modal-opened');
    } else {
      eventBridge.emit('modal-closed');
    }
    if (activeTab === 'world') {
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }
  }, [activeTab, activeDialog, activeInspection, isPaused, showCreationModal, showShopModal, questCelebration]);

  // Switch BGM automatically based on active quest mode / cutscene / current map
  useEffect(() => {
    if (activeStoryCutscene || cutsceneState.active) {
      sfx.startCutsceneBGM();
    } else if (activeTab === 'boss') {
      sfx.startBossBGM();
    } else if (activeTab === 'codelab') {
      sfx.startCodeLabBGM();
    } else if (activeTab === 'puzzle') {
      sfx.startPuzzleBGM();
    } else if (activeTab === 'maze') {
      sfx.startMazeBGM();
    } else if (activeTab === 'parsons') {
      sfx.startParsonsBGM();
    } else if (sfx.isUnlocked) {
      if (currentMapScene === 'ArcaneCitadelScene') {
        sfx.startArcaneCitadelBGM();
      } else if (currentMapScene === 'LogicForestDeepScene') {
        sfx.startLogicForestBGM();
      } else {
        sfx.startForestBGM();
      }
    }
  }, [activeTab, currentMapScene, activeStoryCutscene, cutsceneState.active]);

  // Fullscreen canvas: force Phaser to re-measure its container when returning to the world view
  useEffect(() => {
    if (activeTab !== 'world') return;
    const t = setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    return () => clearTimeout(t);
  }, [activeTab]);

  // Handle activeInspection keyboard listeners (close with E, Space, Escape, Enter)
  useEffect(() => {
    if (!activeInspection) return;

    const handleInspectionKey = (e) => {
      if (['Escape', 'KeyE', 'Space', 'Enter'].includes(e.code) || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        e.stopPropagation();
        setActiveInspection(null);
      }
    };

    window.addEventListener('keydown', handleInspectionKey, true);
    return () => window.removeEventListener('keydown', handleInspectionKey, true);
  }, [activeInspection]);

  // Auto-hide minimalist area toast after 2.2s
  useEffect(() => {
    if (!areaToast) return;
    const t = setTimeout(() => setAreaToast(null), 2200);
    return () => clearTimeout(t);
  }, [areaToast]);

  // Listen to EventBridge events
  useEffect(() => {
    const unsubArea = eventBridge.on('area-entered', (area) => {
      setCurrentArea(area);
      setAreaToast(area);
    });

    const unsubObj = eventBridge.on('object-interact', async (data) => {
      setActiveInspection(data);
      if (data?.type === 'chest' && !data.alreadyOpened && data.chestDbId && data.xpReward > 0) {
        try {
          const res = await questService.claimChest(data.chestDbId, data.xpReward, data.title);
          if (res && !res.already_claimed) {
            sfx.successFanfare();
            await refreshPlayerData();
          }
        } catch {
          sfx.successFanfare();
          setPlayerProfile((prev) => ({
            ...prev,
            total_xp: prev.total_xp + data.xpReward,
            account_level: Math.floor((prev.total_xp + data.xpReward) / 200) + 1
          }));
        }
      }
    });

    const unsubNpc = eventBridge.on('npc-interact', (data) => {
      handleNpcInteract(data);
    });

    const unsubCutscene = eventBridge.on('cutscene-state', (state) => {
      setCutsceneState(state || { active: false, caption: '' });
    });

    const unsubTransition = eventBridge.on('map-transition', (state) => {
      setMapTransition(state || { active: false, label: '' });
    });

    const unsubMapChanged = eventBridge.on('map-changed', (data) => {
      if (data?.scene) {
        setCurrentMapScene(data.scene);
        const chapterStory = CHAPTER_STORY_CUTSCENES[data.scene];
        if (chapterStory) {
          try {
            const seen = JSON.parse(localStorage.getItem('codequest_seen_stories') || '{}');
            if (!seen[chapterStory.id]) {
              seen[chapterStory.id] = true;
              localStorage.setItem('codequest_seen_stories', JSON.stringify(seen));
              setTimeout(() => {
                setActiveStoryCutscene({ story: chapterStory });
              }, 700);
            }
          } catch {
            // ignore storage errors
          }
        }
      }
    });

    // Global keyboard shortcuts (ESC for Pause, J for Journal)
    const handleGlobalKeyDown = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target.closest && e.target.closest('.cm-editor'))) return;

      if (e.key === 'Escape' && !showTitleScreen && !activeDialog && !activeInspection && !questCelebration && !activeStoryCutscene) {
        setIsPaused((prev) => !prev);
      }
      if ((e.key === 'j' || e.key === 'J') && activeTab === 'world' && !activeDialog && !activeInspection) {
        setActiveTab('journal');
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);

    return () => {
      unsubArea();
      unsubObj();
      unsubNpc();
      unsubCutscene();
      unsubTransition();
      unsubMapChanged();
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [activeTab, activeDialog, activeInspection, questCelebration]);

  const handleCharacterCreated = ({ characterName }) => {
    sfx.successFanfare();
    setPlayerProfile((prev) => ({ ...prev, character_name: characterName }));
    localStorage.setItem('codequest_character_created', 'true');
    setShowCreationModal(false);
    // Sync to backend in background so APK/offline never hangs on a black screen
    questService.updateProfile(characterName).catch(() => {});
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
      setActiveStoryCutscene({ story: getChapter1Opening(characterName) });
    }, 180);
  };

  const handleToggleSound = () => {
    const muted = sfx.toggleMute();
    setIsAudioMuted(muted);
  };

  const handleVolumeChange = (e) => {
    const val = Number(e.target.value);
    setVolumeLevel(val);
    sfx.setVolume(val / 100);
    sfx.playTone(700, 'square', 0.08, 0.4);
  };

  const refreshPlayerData = async () => {
    try {
      const data = await questService.getPlayerProfile();
      if (data && data.profile) {
        setPlayerProfile(data.profile);
        setPlayerStats(data.stats);
        setLogicCoins(data.stats?.logic_coins ?? data.profile?.total_xp ?? 0);
        setInventory(data.inventory || []);
      }
    } catch (err) {
      console.warn('Gagal memuat profil player:', err);
    }
  };

  const handleUseShopItem = async (itemSlug) => {
    try {
      const res = await questService.useShopItem(itemSlug);
      if (res?.success) {
        await refreshPlayerData();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const loadQuests = async () => {
    try {
      setLoadingQuests(true);
      const [ch1, ch2, ch3] = await Promise.all([
        questService.getQuests('the-awakening'),
        questService.getQuests('the-forest-of-loops').catch(() => ({ quests: [] })),
        questService.getQuests('arcane-citadel').catch(() => ({ quests: [] })),
      ]);
      const mergedQuests = [...(ch1?.quests || []), ...(ch2?.quests || []), ...(ch3?.quests || [])];
      if (mergedQuests.length > 0) {
        setQuests(mergedQuests);
        setApiConnected(true);

        // Pick the current active/available quest (prefer available over completed)
        const activeQ =
          mergedQuests.find((q) => q.progress_status === 'available' || q.progress_status === 'in_progress') ||
          mergedQuests.find((q) => q.progress_status !== 'locked') ||
          mergedQuests[0];

        if (activeQ) {
          setTrackedQuest(activeQ);
          selectQuest(activeQ.id);
        }
      }
    } catch (err) {
      console.warn('API backend unreachable. Memakai fallback lokal.', err);
      setApiConnected(false);
      const fallbackQuests = [
        { id: 1, name: 'The First Contact', quest_type: 'story', is_required: true, xp_reward: 50, progress_status: 'mastered', description: 'Temui Eron the Codekeeper di pusat Logic Forest untuk memulihkan kristal energi desa.' },
        { id: 2, name: 'The Lost Delivery', quest_type: 'side', is_required: true, xp_reward: 75, progress_status: 'available', description: 'Bantu Milo the Courier menyusun kembali algoritma langkah pengantaran bahan logis.' },
        { id: 4, name: 'The Broken Machine', quest_type: 'bug_hunter', is_required: true, xp_reward: 100, progress_status: 'locked', description: 'Perbaiki pompa air hidrolik Variable Lake bersama Nova the Engineer.' },
        { id: 6, name: 'Condition Bridge Gate', quest_type: 'story', is_required: true, xp_reward: 120, progress_status: 'locked', description: 'Pecahkan kondisi Boolean Captain Silas untuk menyeberangi jembatan.' },
        { id: 8, name: 'Repeating Woods Loops', quest_type: 'story', is_required: true, xp_reward: 150, progress_status: 'locked', description: 'Bantu Lyra menghentikan pertumbuhan pohon liar dengan batas terminasi loop.' },
        { id: 11, name: 'The Glitch Sovereign', quest_type: 'boss', is_required: true, xp_reward: 300, progress_status: 'locked', description: 'Masuki Glitch Dungeon dan kalahkan Master Glitch!' }
      ];
      setQuests(fallbackQuests);
      setTrackedQuest(fallbackQuests[1]);
      selectQuest(2);
    } finally {
      setLoadingQuests(false);
    }
  };

  useEffect(() => {
    refreshPlayerData();
    loadQuests();
  }, []);

  const selectQuest = async (questId) => {
    const qObj = quests.find((q) => Number(q.id) === Number(questId));
    if (qObj && qObj.progress_status === 'locked') {
      sfx.errorBuzz();
      return;
    }

    try {
      const data = await questService.getQuestDetail(questId);
      const status = data.progress?.status || (qObj ? qObj.progress_status : 'available');

      setCurrentQuest({
        ...data.quest,
        progress_status: status,
        prerequisites: data.prerequisites || []
      });

      if (data.challenge) {
        setChallenge(data.challenge);
        setCode(data.challenge.starter_code || '');
      } else {
        setChallenge(null);
        setCode('// Tantangan visual atau eksplorasi.');
      }
      setEvaluation(null);
      setOutput('');
      setHintsUsed(0);
    } catch (err) {
      console.warn('Gagal detail quest dari API, memakai data lokal:', err);
      if (qObj) {
        setCurrentQuest(qObj);
        if (Number(questId) === 1) {
          setCode(`// Quest #1: The First Contact\nfunction activateCrystal() {\n  // Deklarasikan variabel status lalu kembalikan nilainya\n}\n\nconsole.log(activateCrystal());`);
        } else if (Number(questId) === 2) {
          setCode(`// Quest #2: Milo the Courier\nfunction getDeliveryRoute() {\n  const step1 = "Ambil Paket";\n  const step2 = "Kirim ke Gerbang";\n  return step1 + " -> " + step2;\n}\n\nconsole.log(getDeliveryRoute());`);
        } else if (Number(questId) === 4) {
          setCode(`// Quest #4: The Broken Machine\nfunction fixWaterPump() {\n  let pumpPressure = 0;\n  // Periksa apakah pumpPressure >= 80\n}\n\nconsole.log(fixWaterPump());`);
        }
      }
    }
  };

  // Open Code Lab or Flowchart Puzzle ONLY from an unlocked quest trigger
  const openQuestChallenge = async (questId) => {
    const list = questsRef.current && questsRef.current.length > 0 ? questsRef.current : quests;
    const targetQ = list.find((q) => Number(q.id) === Number(questId));
    if (targetQ && targetQ.progress_status === 'locked') {
      sfx.errorBuzz();
      return;
    }
    await selectQuest(questId);
    if (Number(questId) === 2) {
      setActiveTab('puzzle');
    } else if (Number(questId) === 13 || Number(questId) === 22) {
      setActiveTab('maze');
    } else if (Number(questId) === 14 || Number(questId) === 20) {
      setActiveTab('parsons');
    } else if (Number(questId) === 11 || Number(questId) === 18 || Number(questId) === 24) {
      const preBossStory = PRE_BOSS_STORY_CUTSCENES[Number(questId)];
      if (preBossStory) {
        setActiveStoryCutscene({
          story: preBossStory,
          onDone: () => setActiveTab('boss'),
        });
      } else {
        setActiveTab('boss');
      }
    } else {
      setActiveTab('codelab');
    }
  };

  const handleNpcInteract = (data) => {
    const list = questsRef.current && questsRef.current.length > 0 ? questsRef.current : quests;
    const npcQuestIds = Array.isArray(data.questIds) && data.questIds.length > 0 ? data.questIds : [data.questId];

    // Pick first available/in_progress quest belonging to this NPC, else fallback to data.questId
    const availableForNpc = npcQuestIds
      .map((id) => list.find((q) => Number(q.id) === Number(id)))
      .find((q) => q && (q.progress_status === 'available' || q.progress_status === 'in_progress'));

    const resolvedQuestId = availableForNpc ? availableForNpc.id : data.questId;
    const targetQuest = list.find((q) => Number(q.id) === Number(resolvedQuestId));
    const isDone = targetQuest ? (targetQuest.progress_status === 'completed' || targetQuest.progress_status === 'mastered') : false;
    const isLocked = targetQuest ? targetQuest.progress_status === 'locked' : (Number(resolvedQuestId) > 1);

    let displayDialog = data.dialogText;
    if (isDone && data.dialogTree?.completed) {
      displayDialog = data.dialogTree.completed;
    } else if (isLocked && data.dialogTree?.locked) {
      displayDialog = data.dialogTree.locked;
    }

    setActiveDialog({
      ...data,
      questId: resolvedQuestId,
      questStatus: targetQuest?.progress_status || data.questStatus,
      hasCodeChallenge: Number(resolvedQuestId) > 0 && !isDone && !isLocked,
      isQuestLocked: isLocked,
      isQuestDone: isDone,
      dialogText: displayDialog,
      targetQuest: targetQuest || null
    });

    if (resolvedQuestId && !isLocked) {
      selectQuest(resolvedQuestId);
    }
  };

  const handleRunCode = async () => {
    if (currentQuest?.progress_status === 'locked') {
      sfx.errorBuzz();
      setOutput('❌ Quest ini masih TERKUNCI! Selesaikan quest sebelumnya terlebih dahulu.');
      return;
    }

    sfx.compileRun();
    setIsRunning(true);
    setOutput('Menguji kode di Isolated Sandbox...\n');
    setEvaluation(null);

    try {
      const res = await questService.runCodeSandbox(code, currentQuest?.id);

      if (res.fallback || !res.success) {
        runBrowserFallback();
        return;
      }

      if (res.is_locked) {
        sfx.errorBuzz();
        setOutput(`❌ Akses Ditolak: ${res.error}`);
        return;
      }

      setOutput(res.output || (res.stderr ? `Error:\n${res.stderr}` : 'Selesai tanpa output.'));
      const isPass = res.score >= 80;

      if (isPass) {
        sfx.playTone(880, 'square', 0.2, 0.4);
      } else {
        sfx.errorBuzz();
      }

      setEvaluation({
        score: res.score,
        status: res.mastery ? res.mastery.toUpperCase() : (isPass ? 'MASTERED' : 'NEEDS PRACTICE'),
        feedback: isPass
          ? 'Output kode sesuai test case! Klik SUBMIT & KLAIM XP untuk klaim hadiah.'
          : 'Output belum sesuai dengan target test case.',
        testResults: res.testResults
      });
    } catch (err) {
      runBrowserFallback();
    } finally {
      setIsRunning(false);
    }
  };

  const runBrowserFallback = () => {
    let capturedLogs = [];
    const customConsole = {
      log: (...args) => capturedLogs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : a)).join(' ')),
      error: (...args) => capturedLogs.push('ERROR: ' + args.join(' ')),
      warn: (...args) => capturedLogs.push('WARN: ' + args.join(' '))
    };

    try {
      const runFn = new Function('console', code);
      runFn(customConsole);

      const actual = capturedLogs.join('\n').trim();
      setOutput(actual || 'Kode berhasil dieksekusi tanpa console.log.');

      const targetExpected = challenge?.test_cases?.[0]?.expected_output || (
        currentQuest?.id === 1 ? 'ONLINE' :
        currentQuest?.id === 2 ? 'Ambil Paket -> Kirim ke Gerbang' :
        currentQuest?.id === 4 ? 'PUMP_STABLE' : 'OK'
      );

      const isMatch = actual.includes(targetExpected) || (actual.toLowerCase().includes(targetExpected.toLowerCase()));

      if (isMatch) {
        sfx.playTone(880, 'square', 0.2, 0.4);
      } else {
        sfx.errorBuzz();
      }

      setEvaluation({
        score: isMatch ? 100 : 40,
        status: isMatch ? 'MASTERED' : 'NEEDS PRACTICE',
        feedback: isMatch
          ? 'Keren! Logika kode sesuai dengan output yang diharapkan.'
          : `Hasil belum cocok. Diharapkan mengandung kata "${targetExpected}".`
      });
    } catch (err) {
      sfx.errorBuzz();
      const educationalError = translateErrorMessage(err.message || String(err));
      setOutput(`⚠️ Evaluasi Eror:\n${err.name}: ${err.message}\n\n💡 Panduan:\n${educationalError}`);
      setEvaluation({
        score: 20,
        status: 'NEEDS PRACTICE',
        feedback: educationalError
      });
    }
  };

  const handleSubmitSolution = async () => {
    if (!currentQuest) return;

    setIsSubmitting(true);
    sfx.compileRun();

    try {
      // Call proper backend API method
      const res = await questService.submitSolution({
        questId: currentQuest.id,
        code,
        hintsUsed,
        timeSpent: 30
      });

      if (!res.passed) {
        sfx.errorBuzz();
        const actualOut = res.eval_result?.output || '(kosong)';
        const expectedOut = res.eval_result?.testResults?.[0]?.expected || getQuestGuide(currentQuest.id).expectedOutput;
        setOutput(`❌ Jawaban belum tepat!\nOutput kamu : ${actualOut}\nSeharusnya  : ${expectedOut}`);
        setEvaluation({
          score: res.score ?? 0,
          status: 'BELUM LULUS',
          feedback: `Output "${actualOut}" belum sesuai dengan Target Output "${expectedOut}". Periksa kembali kodemu lalu coba lagi!`
        });
        return;
      }

      sfx.successFanfare();

      setQuestCelebration({
        questName: currentQuest.name,
        sortOrder: currentQuest.id,
        xpAwarded: res.xp_awarded || currentQuest.xp_reward || 50,
        score: res.score || 100,
        mastery: res.mastery || 'proficient',
        unlockedQuest: res.unlocked_quest || null
      });

      await refreshPlayerData();
      await loadQuests();
    } catch (err) {
      // Local fallback submission
      sfx.successFanfare();
      const xp = currentQuest.xp_reward || 50;

      setPlayerProfile((prev) => ({
        ...prev,
        total_xp: prev.total_xp + xp,
        account_level: Math.floor((prev.total_xp + xp) / 200) + 1
      }));

      // Unlock next quest in local array
      setQuests((prev) =>
        prev.map((q) => {
          if (q.id === currentQuest.id) return { ...q, progress_status: 'completed' };
          if (q.id === currentQuest.id + 1) return { ...q, progress_status: 'available' };
          return q;
        })
      );

      const nextQ = quests.find((q) => q.id === currentQuest.id + 1) || null;

      setQuestCelebration({
        questName: currentQuest.name,
        sortOrder: currentQuest.id,
        xpAwarded: xp,
        score: 100,
        mastery: 'mastered',
        unlockedQuest: nextQ
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`${activeTab === 'world' ? 'h-full overflow-hidden' : 'min-h-full compact:h-full compact:overflow-hidden'} bg-[#07050c] text-[#f6efe2] flex flex-col select-none`}>
      {/* Landing Page / RPG Title Screen */}
      {showTitleScreen && (
        <TitleScreen
          hasSaveData={
            localStorage.getItem('codequest_character_created') === 'true' ||
            (playerProfile?.total_xp || 0) > 0
          }
          playerProfile={playerProfile}
          isAudioMuted={isAudioMuted}
          onToggleSound={handleToggleSound}
          onContinue={() => {
            tryLockLandscape();
            sessionStorage.setItem('codequest_in_game', 'true');
            setShowTitleScreen(false);
            setShowCreationModal(false);
            setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
          }}
          onStartNewGame={() => {
            tryLockLandscape();
            sessionStorage.setItem('codequest_in_game', 'true');
            localStorage.removeItem('codequest_character_created');
            localStorage.removeItem('codequest_seen_stories');
            localStorage.removeItem('codequest_last_pos');
            setPlayerProfile({ character_name: 'Apprentice Coder', account_level: 1, total_xp: 0 });
            if (currentMapScene !== 'LogicForestScene') {
              eventBridge.emit('portal-travel', { targetScene: 'LogicForestScene' });
            } else {
              window.dispatchEvent(new CustomEvent('codequest-respawn'));
            }
            // Transition immediately; reset backend in background without blocking UI
            setShowTitleScreen(false);
            setShowCreationModal(true);
            setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
            questService.resetProgress()
              .then(() => Promise.all([refreshPlayerData(), loadQuests()]))
              .catch((err) => console.warn('Gagal reset progres di server:', err));
          }}
        />
      )}

      {/* Modal Karakter Pemain Awal */}
      {!showTitleScreen && showCreationModal && (
        <CharacterCreationModal onComplete={handleCharacterCreated} />
      )}

      {/* Visual Novel Story Cutscene Panel (Boss Victory & Chapter Transition) */}
      {activeStoryCutscene && (
        <StoryCutsceneModal
          story={activeStoryCutscene.story}
          onClose={() => {
            const onDone = activeStoryCutscene.onDone;
            setActiveStoryCutscene(null);
            if (onDone) onDone();
          }}
        />
      )}

      {/* Perayaan Kemenangan Quest Selesai */}
      {questCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 compact:p-2 animate-fade-in overflow-hidden">
          <div className="rpg-panel p-6 compact:p-3.5 max-w-md w-full relative text-center space-y-4 compact:space-y-2 overflow-hidden">
            <div className="mx-auto w-16 h-16 compact:w-11 compact:h-11 rpg-portrait overflow-hidden flex items-end justify-center animate-bounce">
              <img
                src="/assets/portraits/hero_happy.png"
                alt="Hero Happy"
                style={{ imageRendering: 'pixelated' }}
                className="w-full h-full object-contain object-bottom"
              />
            </div>
            <div>
              <span className="text-[10px] font-pixel uppercase px-2.5 py-0.5 rounded-sm bg-[#2c1e0f] text-[#fde047] border border-[#cfa044] font-bold">
                ✦ MISI SELESAI!
              </span>
              <h2 className="text-lg font-pixel font-bold text-[#fde047] mt-2">
                #{questCelebration.sortOrder} {questCelebration.questName}
              </h2>
              <div className="text-xs text-[#c4b293] mt-1">
                Mantra kodemu berhasil memulihkan logika wilayah ini!
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 rpg-subpanel">
              <div className="p-2.5 bg-[#191324] border border-[#4d3b2a] rounded-sm">
                <div className="text-[10px] font-pixel text-[#c4b293] uppercase">Peringkat</div>
                <div className="text-xs font-pixel font-bold text-[#fde047] mt-1">
                  ⭐ {(questCelebration.mastery || 'mastered').toUpperCase()}
                </div>
              </div>
              <div className="p-2.5 bg-[#191324] border border-[#4d3b2a] rounded-sm">
                <div className="text-[10px] font-pixel text-[#c4b293] uppercase">Hadiah XP</div>
                <div className="text-sm font-pixel font-bold text-[#4ade80] mt-1">
                  +{questCelebration.xpAwarded} XP
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  sfx.uiClick();
                  const doneId = questCelebration.sortOrder;
                  setQuestCelebration(null);
                  setActiveTab('world');
                  const bossStory = BOSS_STORY_CUTSCENES[Number(doneId)];
                  if (bossStory) {
                    setActiveStoryCutscene({
                      story: bossStory,
                      onDone: () => {
                        setTimeout(() => {
                          eventBridge.emit('play-cutscene', { questId: doneId });
                        }, 200);
                      },
                    });
                  } else {
                    setTimeout(() => {
                      eventBridge.emit('play-cutscene', { questId: doneId });
                    }, 320);
                  }
                }}
                className="flex-1 px-4 py-2.5 rpg-btn rpg-btn-wood text-[11px] font-bold"
              >
                🗺️ DUNIA
              </button>
              {questCelebration.unlockedQuest && (
                <button
                  onClick={() => {
                    sfx.uiClick();
                    const doneId = questCelebration.sortOrder;
                    setTrackedQuest(questCelebration.unlockedQuest);
                    setQuestCelebration(null);
                    setActiveTab('world');
                    const bossStory = BOSS_STORY_CUTSCENES[Number(doneId)];
                    if (bossStory) {
                      setActiveStoryCutscene({
                        story: bossStory,
                        onDone: () => {
                          setTimeout(() => {
                            eventBridge.emit('play-cutscene', { questId: doneId });
                          }, 250);
                        },
                      });
                    } else {
                      setTimeout(() => {
                        eventBridge.emit('play-cutscene', { questId: doneId });
                      }, 320);
                    }
                  }}
                  className="flex-1 px-4 py-2.5 rpg-btn rpg-btn-gold text-[11px] font-bold"
                >
                  🧭 MISI #{questCelebration.unlockedQuest.id} &rarr;
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Pemeriksaan Objek (Peti, Papan Petunjuk, dll) */}
      {activeInspection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 compact:p-2 animate-fade-in overflow-hidden">
          <div className="w-full max-w-md rpg-panel p-5 compact:p-3 text-[#f6efe2] space-y-3 compact:space-y-2 overflow-hidden">
            <div className="flex justify-between items-center border-b-2 border-[#4d3b2a] pb-2">
              <h3 className="font-pixel font-bold text-[#fde047] text-sm flex items-center gap-2">
                <span>📜</span>
                <span>{activeInspection.title}</span>
              </h3>
              <button
                onClick={() => setActiveInspection(null)}
                className="rpg-btn rpg-btn-wood text-[10px] px-2 py-1"
              >
                ✕
              </button>
            </div>
            <p className="text-sm text-[#f6efe2] whitespace-pre-wrap leading-relaxed">
              {activeInspection.message}
            </p>
            <div className="pt-2 flex justify-between items-center text-xs text-[#c4b293]">
              <span>Tekan <kbd className="rpg-kbd">E</kbd> atau <kbd className="rpg-kbd">ESC</kbd></span>
              <button
                onClick={() => setActiveInspection(null)}
                className="rpg-btn rpg-btn-gold px-4 py-1.5 font-bold text-[11px]"
              >
                TUTUP [E]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Menu Modal */}
      <PauseMenu
        isOpen={isPaused}
        onClose={() => setIsPaused(false)}
        isMuted={isAudioMuted}
        onToggleSound={handleToggleSound}
        volume={volumeLevel}
        onVolumeChange={handleVolumeChange}
        onRespawn={() => {
          window.dispatchEvent(new CustomEvent('codequest-respawn'));
        }}
        onReturnToTitle={() => {
          sessionStorage.removeItem('codequest_in_game');
          setIsPaused(false);
          setShowTitleScreen(true);
        }}
      />

      {/* Top HUD Bar */}
      <GameHUD
        playerProfile={playerProfile}
        logicCoins={logicCoins}
        currentArea={currentArea}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenPause={() => setIsPaused(true)}
        isAudioMuted={isAudioMuted}
        onToggleSound={handleToggleSound}
      />

      {/* Main Content Viewports */}
      <main className="flex-1 min-h-0 relative flex flex-col overflow-hidden">
        {/* WORLD VIEW: Keep mounted & sized (never display:none) so Phaser WebGL/camera never collapses to 0x0! */}
        <div
          className={`absolute inset-0 bg-slate-950 overflow-hidden transition-opacity duration-150 ${
            activeTab === 'world'
              ? 'opacity-100 pointer-events-auto z-10'
              : 'opacity-0 pointer-events-none z-0'
          }`}
        >
          <GameCanvas
            quests={quests}
            isWorldActive={activeTab === 'world'}
            onNpcInteract={handleNpcInteract}
            onObjectInteract={(data) => setActiveInspection(data)}
          />

          <Minimap trackedQuest={trackedQuest} currentArea={currentArea} />

          {/* Minimalist Region Discovery Pill */}
          {areaToast && !cutsceneState.active && (
            <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 bg-[#14101e]/90 border border-[#cfa044]/75 rounded-sm shadow-md animate-fade-in">
              <span
                className="w-2 h-2 rotate-45 border border-black shrink-0"
                style={{ backgroundColor: areaToast.color || '#fde047' }}
              />
              <span className="text-[10px] font-pixel font-bold text-[#fde047] whitespace-nowrap">
                {areaToast.name}
              </span>
            </div>
          )}

          {/* Map Portal Transition Overlay */}
          {mapTransition.active && (
            <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] animate-fade-in">
              <div className="px-6 py-3.5 rpg-panel flex items-center gap-3">
                <span className="text-xl animate-spin">🌀</span>
                <span className="text-xs sm:text-sm font-pixel font-bold text-[#fde047]">
                  {mapTransition.label || 'BERPINDAH WILAYAH...'}
                </span>
              </div>
            </div>
          )}

          {/* Cinematic Cutscene Letterbox & Expressive Subtitle */}
          {cutsceneState.active && (
            <>
              <div className="pointer-events-none absolute top-0 inset-x-0 h-10 bg-black/90 z-40 border-b border-amber-500/30 flex items-center justify-center">
                <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-amber-400/90">
                  🎬 CUTSCENE PERUBAHAN DUNIA
                </span>
              </div>
              <div className="pointer-events-none absolute bottom-0 inset-x-0 min-h-[76px] py-2 bg-black/90 z-40 border-t border-amber-500/30 flex items-center justify-center px-6">
                <div className="flex items-center gap-3 max-w-2xl">
                  {cutsceneState.portrait && (
                    <img
                      src={cutsceneState.portrait}
                      alt={cutsceneState.speaker || 'NPC'}
                      style={{ imageRendering: 'pixelated' }}
                      className="w-12 h-12 rounded-lg border border-amber-400/60 bg-slate-900 object-contain shrink-0"
                    />
                  )}
                  <div className="text-left">
                    {cutsceneState.speaker && (
                      <div className="text-[10px] font-mono font-bold text-amber-400 uppercase">
                        {cutsceneState.speaker}
                      </div>
                    )}
                    <p className="text-xs sm:text-sm font-mono font-bold text-amber-100 leading-snug">
                      {cutsceneState.caption}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          <QuestTracker
            trackedQuest={trackedQuest}
            onOpenJournal={() => setActiveTab('journal')}
          />

          <DialogBox
            dialogData={activeDialog}
            onClose={() => setActiveDialog(null)}
            onOpenChallenge={(qId) => {
              openQuestChallenge(qId);
              setActiveDialog(null);
            }}
            onOpenPuzzle={(qId) => {
              openQuestChallenge(qId);
              setActiveDialog(null);
            }}
            onOpenMaze={(qId) => {
              openQuestChallenge(qId);
              setActiveDialog(null);
            }}
            onOpenParsons={(qId) => {
              openQuestChallenge(qId);
              setActiveDialog(null);
            }}
            onOpenBoss={(qId) => {
              openQuestChallenge(qId);
              setActiveDialog(null);
            }}
            onOpenShop={() => {
              setActiveDialog(null);
              setShowShopModal(true);
            }}
          />

          <VirtualDpad
            hidden={cutsceneState.active || !!activeDialog || !!activeInspection}
            onDirection={(dir) => {
              window.dispatchEvent(new CustomEvent('phaser-move', { detail: dir }));
            }}
            onInteract={() => {
              sfx.uiClick();
              if (activeDialog) {
                setActiveDialog(null);
              } else {
                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e' }));
              }
            }}
            onOpenJournal={() => {
              sfx.uiClick();
              setActiveTab('journal');
            }}
            onOpenPause={() => {
              sfx.uiClick();
              setIsPaused(true);
            }}
          />

          {/* Mobile Portrait -> Rotate to Landscape Prompt */}
          {isPortraitMobile && !dismissPortraitWarn && (
            <div className="fixed inset-0 z-[150] bg-[#0b0910]/95 backdrop-blur-md flex items-center justify-center p-6 text-center select-none">
              <div className="rpg-panel max-w-sm w-full p-6 space-y-4">
                <div className="text-4xl animate-bounce">📱↻</div>
                <h3 className="text-sm font-pixel font-bold text-[#fde047]">
                  PUTAR LAYAR KE LANDSCAPE
                </h3>
                <p className="text-xs text-[#e6d7c3] leading-relaxed">
                  Untuk tampilan RPG mobile dan kontrol HUD terbaik, putar HP ke posisi mendatar (landscape).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    tryLockLandscape();
                    setDismissPortraitWarn(true);
                  }}
                  className="rpg-btn rpg-btn-wood px-4 py-2 text-[11px] font-bold cursor-pointer"
                >
                  Lanjut Tetap (Mode Potret)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* CODE LAB VIEW — 16-Bit Arcane Grimoire Tome */}
        {activeTab === 'codelab' && (
          <div className="relative z-20 bg-[#0b0910] flex-1 min-h-0 p-4 compact:p-1.5 max-w-6xl compact:max-w-none mx-auto w-full flex flex-col space-y-4 compact:space-y-1.5 overflow-y-auto compact:overflow-hidden animate-fade-in">
            {/* Top Bar */}
            <div className="flex justify-between items-center gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={() => setActiveTab('world')}
                  className="rpg-btn rpg-btn-wood px-3.5 py-1.5 compact:px-2 compact:py-1 font-bold text-[11px] compact:text-[10px] flex items-center gap-1.5 shrink-0"
                >
                  <span>&larr;</span>
                  <span className="compact:hidden">🗺️ KEMBALI KE DUNIA</span>
                  <span className="hidden compact:inline">DUNIA</span>
                </button>
                {/* Compact inline quest title */}
                <div className="hidden compact:flex items-center gap-1.5 min-w-0">
                  <span className="text-[9px] px-1.5 py-0.5 rounded-sm font-pixel font-bold bg-[#2c1e0f] text-[#fde047] border border-[#cfa044] shrink-0">
                    #{currentQuest ? currentQuest.id : 1}
                  </span>
                  <h2 className="text-[11px] font-pixel font-bold text-[#fde047] truncate">
                    {currentQuest ? currentQuest.name : 'Memuat...'}
                  </h2>
                  <span className="text-[9px] px-1.5 py-0.5 rounded-sm font-pixel bg-[#261938] text-[#d8b4fe] border border-[#9333ea]/50 shrink-0">
                    {challenge ? challenge.language.toUpperCase() : 'JS'} • +{currentQuest?.xp_reward || 50}XP
                  </span>
                </div>
              </div>
              <div className="flex compact:hidden items-center gap-2 text-xs text-[#c4b293]">
                <span>Pintasan:</span>
                <kbd className="rpg-kbd">Ctrl + Enter</kbd>
                <span>Uji Mantra</span>
              </div>
              <div className="hidden compact:inline-flex items-center gap-1.5 px-2 py-0.5 rpg-subpanel text-[10px] shrink-0">
                <span className="font-pixel text-[9px] text-[#c4b293]">🎯</span>
                <span className="text-[#4ade80] font-bold font-mono">
                  {challenge?.test_cases?.[0]?.expected_output || getQuestGuide(currentQuest?.id).expectedOutput}
                </span>
              </div>
            </div>

            {/* Responsive Body: stacked on desktop, 2-column 1-screen on compact mobile landscape */}
            <div className="flex flex-col space-y-4 compact:space-y-0 compact:flex-1 compact:min-h-0 compact:grid compact:grid-cols-12 compact:gap-1.5 compact:overflow-hidden">
              {/* LEFT COLUMN (Desktop: top full-width cards; Compact: col-span-5) */}
              <div className="flex flex-col space-y-4 compact:space-y-1.5 compact:col-span-5 compact:min-h-0 compact:overflow-hidden">
                {/* Compact Guide/Hint Toggle */}
                <div className="hidden compact:flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCodeLabPanel('guide')}
                    className={`rpg-btn px-2 py-0.5 text-[9px] font-bold ${codeLabPanel === 'guide' ? 'rpg-btn-gold' : 'rpg-btn-wood'}`}
                  >
                    📋 MISI &amp; RUNE
                  </button>
                  <button
                    type="button"
                    onClick={() => setCodeLabPanel('hint')}
                    className={`rpg-btn px-2 py-0.5 text-[9px] font-bold ${codeLabPanel === 'hint' ? 'rpg-btn-arcane' : 'rpg-btn-wood'}`}
                  >
                    💡 PETUNJUK
                  </button>
                  <button
                    type="button"
                    onClick={() => setCodeLabPanel('output')}
                    className={`rpg-btn px-2 py-0.5 text-[9px] font-bold ${codeLabPanel === 'output' ? 'rpg-btn-emerald' : 'rpg-btn-wood'}`}
                  >
                    🔮 OUTPUT{evaluation ? ` (${evaluation.score})` : ''}
                  </button>
                </div>

                {/* Quest Guide & Objective Header */}
                <div className={`rpg-panel p-5 compact:p-2 flex flex-col md:flex-row compact:flex-col md:items-center compact:items-stretch justify-between gap-4 compact:gap-1.5 compact:flex-1 compact:min-h-0 compact:overflow-hidden ${codeLabPanel !== 'guide' ? 'compact:hidden' : ''}`}>
                  <div className="space-y-2.5 compact:space-y-1 flex-1 compact:min-h-0 compact:flex compact:flex-col">
                    <div className="flex compact:hidden flex-wrap items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-sm font-pixel font-bold bg-[#2c1e0f] text-[#fde047] border border-[#cfa044]">
                        MISI #{currentQuest ? currentQuest.id : 1}
                      </span>
                      <h2 className="text-base sm:text-lg font-pixel font-bold text-[#fde047]">
                        {currentQuest ? currentQuest.name : 'Memuat Misi...'}
                      </h2>
                      {currentQuest?.progress_status && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-sm font-pixel font-bold uppercase border ${
                          currentQuest.progress_status === 'mastered' || currentQuest.progress_status === 'completed'
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                            : 'bg-sky-950 text-sky-300 border-sky-700'
                        }`}>
                          {currentQuest.progress_status}
                        </span>
                      )}
                      <span className="text-[10px] px-2 py-0.5 rounded-sm font-pixel bg-[#261938] text-[#d8b4fe] border border-[#9333ea]/50">
                        {getQuestGuide(currentQuest?.id).concept}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 compact:grid-cols-1 gap-3 compact:gap-1 pt-1 compact:pt-0 text-xs compact:text-[10px] compact:flex-1 compact:min-h-0 compact:overflow-hidden">
                      <div className="rpg-subpanel p-3 compact:p-1.5 space-y-1 compact:space-y-0.5">
                        <div className="font-pixel font-bold text-[#7dd3fc] text-[10px] compact:text-[9px] uppercase">📖 KISAH &amp; STUDI KASUS</div>
                        <p className="text-[#f6efe2] leading-relaxed compact:leading-tight">
                          {getQuestGuide(currentQuest?.id).caseStudy}
                        </p>
                      </div>
                      <div className="rpg-subpanel p-3 compact:p-1.5 space-y-1 compact:space-y-0.5 compact:flex-1 compact:min-h-0 compact:overflow-hidden">
                        <div className="font-pixel font-bold text-[#fde047] text-[10px] compact:text-[9px] uppercase">📋 INSTRUKSI MANTRA</div>
                        <ul className="list-disc list-inside text-[#f6efe2] space-y-0.5 leading-relaxed compact:leading-tight">
                          {getQuestGuide(currentQuest?.id).instructions.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="inline-flex compact:hidden items-center gap-2 px-3 py-1.5 rpg-subpanel text-xs mt-1">
                      <span className="font-pixel text-[10px] text-[#c4b293]">🎯 TARGET OUTPUT:</span>
                      <span className="text-[#4ade80] font-bold">
                        {challenge?.test_cases?.[0]?.expected_output || getQuestGuide(currentQuest?.id).expectedOutput}
                      </span>
                    </div>
                  </div>

                  <div className="flex compact:hidden flex-row md:flex-col items-center md:items-end justify-between gap-2 shrink-0 border-t md:border-t-0 border-[#4d3b2a] pt-2 md:pt-0">
                    <span className="text-[11px] font-pixel bg-[#261938] text-[#e9d5ff] px-3 py-1 rounded-sm border border-[#a855f7]/60">
                      📜 {challenge ? challenge.language.toUpperCase() : 'JAVASCRIPT'}
                    </span>
                    <div className="text-xs font-pixel font-bold text-[#fde047]">
                      HADIAH: +{currentQuest?.xp_reward || 50} XP
                    </div>
                  </div>
                </div>

                {/* Live Keyword Checklist */}
                {(() => {
                  const kwList = getQuestGuide(currentQuest?.id).keywords || [];
                  if (kwList.length === 0) return null;
                  const matchedCount = kwList.filter((kw) => kw.match.test(code || '')).length;
                  return (
                    <div className={`rpg-panel p-3.5 compact:p-1.5 space-y-2 compact:space-y-1 shrink-0 ${codeLabPanel !== 'guide' ? 'compact:hidden' : ''}`}>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs compact:text-[9px]">
                        <span className="font-pixel text-[11px] compact:text-[9px] font-bold text-[#fde047] flex items-center gap-1">
                          <span>🔑</span>
                          <span>RUNE WAJIB:</span>
                        </span>
                        <span className={`text-[10px] compact:text-[8px] font-pixel font-bold px-2 compact:px-1.5 py-0.5 rounded-sm border ${
                          matchedCount === kwList.length
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
                            : 'rpg-subpanel text-[#c4b293]'
                        }`}>
                          {matchedCount}/{kwList.length} AKTIF
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 compact:gap-1">
                        {kwList.map((kw, i) => {
                          const isPresent = kw.match.test(code || '');
                          return (
                            <span
                              key={i}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 compact:px-1.5 compact:py-0.5 rounded-sm border text-xs compact:text-[9px] font-semibold transition-all ${
                                isPresent
                                  ? 'bg-emerald-950/90 border-emerald-500 text-emerald-300'
                                  : 'bg-rose-950/80 border-rose-500/80 text-rose-300'
                              }`}
                            >
                              <span>{isPresent ? '✓' : '✗'}</span>
                              <span>{kw.label}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Compact-only Hint panel */}
                <div className={`hidden compact:flex compact:flex-col compact:flex-1 compact:min-h-0 compact:overflow-y-auto ${codeLabPanel !== 'hint' ? '!hidden' : ''}`}>
                  <HintAccordion currentQuest={currentQuest} onUseHint={(lvl) => setHintsUsed(lvl)} />
                </div>

                {/* Compact-only Output & Evaluation panel */}
                <div className={`hidden compact:flex compact:flex-col compact:gap-1.5 compact:flex-1 compact:min-h-0 compact:overflow-y-auto ${codeLabPanel !== 'output' ? '!hidden' : ''}`}>
                  <div className="rpg-subpanel p-2 text-[10px] flex-1 min-h-0 overflow-y-auto">
                    <div className="font-pixel text-[9px] text-[#fde047] mb-1 border-b border-[#3b2c1e] pb-0.5 flex justify-between">
                      <span>🔮 HASIL EKSEKUSI:</span>
                      <span className="text-[#c4b293]">{apiConnected ? 'ONLINE' : 'LOCAL'}</span>
                    </div>
                    <pre className="text-[#f6efe2] whitespace-pre-wrap leading-tight font-mono">
                      {output || 'Belum ada eksekusi. Klik RUN TEST.'}
                    </pre>
                  </div>
                  {evaluation && (
                    <div className={`p-2 rounded border text-[10px] shrink-0 ${
                      evaluation.score >= 80
                        ? 'bg-emerald-950/40 border-emerald-500 text-emerald-200'
                        : 'bg-rose-950/40 border-rose-500 text-rose-200'
                    }`}>
                      <div className="font-bold flex justify-between">
                        <span>{evaluation.status}</span>
                        <span>{evaluation.score}/100</span>
                      </div>
                      <p className="mt-0.5 leading-tight">{evaluation.feedback}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN (Desktop: stacked below; Compact: col-span-7) */}
              <div className="flex flex-col space-y-4 compact:space-y-1 compact:col-span-7 compact:min-h-0 compact:overflow-hidden">
                {/* CodeMirror Component */}
                <div className="space-y-2 compact:space-y-1 compact:flex-1 compact:min-h-0 compact:flex compact:flex-col">
                  <div className="flex justify-between items-center text-xs compact:text-[10px] text-[#ebd9b8] px-1 shrink-0">
                    <span className="font-pixel text-[11px] compact:text-[9px] text-[#fde047]">
                      ✒️ MEJA MANTRA KODE ({(challenge?.language || 'javascript').toUpperCase()})
                    </span>
                    <button
                      onClick={() => {
                        sfx.uiClick();
                        if (challenge?.starter_code) setCode(challenge.starter_code);
                        else if (currentQuest?.id === 1) setCode(`// Quest #1: The First Contact\nfunction activateCrystal() {\n  // Deklarasikan variabel status lalu kembalikan nilainya\n}\n\nconsole.log(activateCrystal());`);
                        else if (currentQuest?.id === 2) setCode(`// Quest #2: Milo the Courier\nfunction getDeliveryRoute() {\n  const step1 = "Ambil Paket";\n  const step2 = "Kirim ke Gerbang";\n  return step1 + " -> " + step2;\n}\n\nconsole.log(getDeliveryRoute());`);
                        else if (currentQuest?.id === 4) setCode(`// Quest #4: The Broken Machine\nfunction fixWaterPump() {\n  let pumpPressure = 0;\n  // Periksa apakah pumpPressure >= 80\n}\n\nconsole.log(fixWaterPump());`);
                      }}
                      className="hover:text-[#fde047] transition underline cursor-pointer font-pixel text-[10px] compact:text-[9px]"
                    >
                      🔄 RESET
                    </button>
                  </div>
                  <div className="rounded-sm overflow-hidden border-3 compact:border-2 border-[#cfa044] shadow-[0_4px_0_#09070d] compact:flex-1 compact:min-h-0">
                    <CodeMirrorEditor
                      value={code}
                      onChange={setCode}
                      language={challenge?.language || 'javascript'}
                      className="h-72 text-sm compact:h-full compact:text-[11px]"
                    />
                  </div>
                </div>

                {/* Compact inline latest output preview strip */}
                {output && (
                  <div
                    onClick={() => setCodeLabPanel('output')}
                    className="hidden compact:flex items-center justify-between gap-2 px-2 py-0.5 rpg-subpanel text-[10px] font-mono shrink-0 cursor-pointer"
                  >
                    <span className="truncate text-[#f6efe2]">🔮 {output.replace(/\s+/g, ' ')}</span>
                    <span className={`font-bold shrink-0 ${evaluation?.score >= 80 ? 'text-[#4ade80]' : 'text-[#fde047]'}`}>
                      {evaluation ? `${evaluation.score}/100` : 'LIHAT'}
                    </span>
                  </div>
                )}

                {/* Run & Submit Action Buttons */}
                <div className="flex flex-wrap justify-between items-center gap-2 compact:gap-1.5 shrink-0">
                  <div className="text-xs compact:text-[9px] font-pixel text-[#c4b293] truncate">
                    STATUS:{' '}
                    <span className={evaluation?.score >= 80 ? 'text-[#4ade80] font-bold' : 'text-[#fde047]'}>
                      {evaluation ? `${evaluation.status} (${evaluation.score}/100)` : 'BELUM DIUJI'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 compact:gap-1.5 shrink-0">
                    <button
                      disabled={isRunning || isSubmitting}
                      onClick={() => {
                        handleRunCode();
                      }}
                      className="rpg-btn rpg-btn-wood px-4 py-2 compact:px-2.5 compact:py-1 font-bold text-xs compact:text-[10px]"
                    >
                      {isRunning ? '⏳...' : '🔍 RUN TEST'}
                    </button>
                    <button
                      disabled={isRunning || isSubmitting}
                      onClick={handleSubmitSolution}
                      className="rpg-btn rpg-btn-emerald px-5 py-2 compact:px-3 compact:py-1 font-bold text-xs compact:text-[10px]"
                    >
                      {isSubmitting ? '⏳...' : '🏆 SUBMIT'}
                    </button>
                  </div>
                </div>

                {/* Desktop Output Console */}
                <div className="rpg-subpanel p-4 text-xs compact:hidden">
                  <div className="font-pixel text-[10px] text-[#fde047] mb-1.5 border-b border-[#3b2c1e] pb-1 flex justify-between">
                    <span>🔮 HASIL EKSEKUSI SANDBOX:</span>
                    <span className="text-[#c4b293]">{apiConnected ? 'SANDBOX ONLINE' : 'LOCAL RUNNER'}</span>
                  </div>
                  <pre className="text-[#f6efe2] whitespace-pre-wrap leading-relaxed min-h-[50px]">
                    {output || 'Belum ada eksekusi. Klik RUN TEST untuk menguji mantra kodemu.'}
                  </pre>
                </div>

                {/* Desktop Hint Accordion */}
                <div className="compact:hidden">
                  <HintAccordion currentQuest={currentQuest} onUseHint={(lvl) => setHintsUsed(lvl)} />
                </div>

                {/* Desktop Evaluation Result */}
                {evaluation && (
                  <div className={`p-4 rounded-xl border compact:hidden ${
                    evaluation.score >= 80
                      ? 'bg-emerald-950/40 border-emerald-500 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500 text-rose-200'
                  }`}>
                    <div className="font-bold flex justify-between text-sm">
                      <span>Evaluasi: {evaluation.status}</span>
                      <span>Skor: {evaluation.score}/100</span>
                    </div>
                    <p className="text-xs mt-1 leading-relaxed">{evaluation.feedback}</p>
                  </div>
                )}

                {/* Desktop Bottom Return Bar */}
                <div className="pt-2 pb-6 flex justify-start compact:hidden">
                  <button
                    onClick={() => setActiveTab('world')}
                    className="rpg-btn rpg-btn-wood px-4 py-2 font-bold text-[11px] flex items-center gap-2"
                  >
                    <span>&larr;</span>
                    <span>🗺️ Kembali Menjelajahi World Map</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VISUAL SEQUENCE PUZZLE VIEW */}
        {activeTab === 'puzzle' && (
          <div className="relative z-20 bg-[#0b0910] flex-1 min-h-0 p-4 compact:p-1.5 max-w-4xl compact:max-w-none mx-auto w-full flex flex-col justify-start space-y-4 compact:space-y-0 overflow-y-auto compact:overflow-hidden animate-fade-in">
            <div className="flex justify-between items-center compact:hidden">
              <button
                onClick={() => setActiveTab('world')}
                className="rpg-btn rpg-btn-wood px-3.5 py-1.5 font-bold text-[11px] flex items-center gap-2"
              >
                <span>&larr;</span>
                <span>🗺️ Kembali ke World Map</span>
              </button>
            </div>
            <div className="w-full rpg-panel p-6 compact:p-1.5 compact:flex-1 compact:min-h-0 compact:overflow-hidden">
              <VisualSequencePuzzle
                quest={currentQuest}
                onClose={() => setActiveTab('world')}
                onComplete={async () => {
                  const targetQuestId = currentQuest?.id || 2;
                  const targetQuestName = currentQuest?.name || 'Susun Urutan Algoritma Pengantaran';
                  try {
                    const res = await questService.submitPuzzleCompletion(targetQuestId);
                    sfx.successFanfare();
                    setQuestCelebration({
                      questName: targetQuestName,
                      sortOrder: targetQuestId,
                      xpAwarded: res.xp_awarded ?? (currentQuest?.xp_reward || 75),
                      score: res.score || 100,
                      mastery: res.mastery || 'mastered',
                      unlockedQuest: res.unlocked_quest || null
                    });
                    await refreshPlayerData();
                    await loadQuests();
                  } catch (err) {
                    sfx.successFanfare();
                    const xp = currentQuest?.xp_reward || 75;
                    setPlayerProfile((prev) => ({
                      ...prev,
                      total_xp: prev.total_xp + xp,
                      account_level: Math.floor((prev.total_xp + xp) / 200) + 1
                    }));
                    setQuests((prev) =>
                      prev.map((q) => {
                        if (q.id === targetQuestId) return { ...q, progress_status: 'mastered' };
                        if (q.id === targetQuestId + 1) return { ...q, progress_status: 'available' };
                        return q;
                      })
                    );
                    const nextQ = quests.find((q) => q.id === targetQuestId + 1) || null;
                    setQuestCelebration({
                      questName: targetQuestName,
                      sortOrder: targetQuestId,
                      xpAwarded: xp,
                      score: 100,
                      mastery: 'mastered',
                      unlockedQuest: nextQ
                    });
                  }
                }}
              />
            </div>
          </div>
        )}

        {/* BOSS BATTLE VIEW (Quest #11 / #18 / #24) */}
        {activeTab === 'boss' && (
          <div className="relative z-20 bg-[#0b0910] flex-1 min-h-0 p-4 compact:p-1.5 max-w-4xl compact:max-w-none mx-auto w-full flex flex-col justify-start space-y-4 compact:space-y-0 overflow-y-auto compact:overflow-hidden animate-fade-in">
            <div className="flex justify-between items-center compact:hidden">
              <button
                onClick={() => setActiveTab('world')}
                className="rpg-btn rpg-btn-wood px-3.5 py-1.5 font-bold text-[11px] flex items-center gap-2"
              >
                <span>&larr;</span>
                <span>🗺️ Kembali ke World Map</span>
              </button>
            </div>
            <BossBattleView
              key={currentQuest?.id || 11}
              quest={currentQuest}
              onClose={() => setActiveTab('world')}
              playerProfile={playerProfile}
              inventory={inventory}
              onUseItem={handleUseShopItem}
              onComplete={async () => {
                const targetQuestId = currentQuest?.id || 11;
                const targetQuestName = currentQuest?.name || 'The First Glitch';
                try {
                  const res = await questService.submitPuzzleCompletion(targetQuestId);
                  sfx.successFanfare();
                  setQuestCelebration({
                    questName: targetQuestName,
                    sortOrder: targetQuestId,
                    xpAwarded: res.xp_awarded ?? (currentQuest?.xp_reward || 250),
                    score: res.score || 100,
                    mastery: res.mastery || 'mastered',
                    unlockedQuest: res.unlocked_quest || null
                  });
                  await refreshPlayerData();
                  await loadQuests();
                } catch (err) {
                  sfx.successFanfare();
                  const xp = currentQuest?.xp_reward || 250;
                  setPlayerProfile((prev) => ({
                    ...prev,
                    total_xp: prev.total_xp + xp,
                    account_level: Math.floor((prev.total_xp + xp) / 200) + 1
                  }));
                  setQuests((prev) =>
                    prev.map((q) => {
                      if (q.id === targetQuestId) return { ...q, progress_status: 'mastered' };
                      if (q.id === targetQuestId + 1) return { ...q, progress_status: 'available' };
                      return q;
                    })
                  );
                  const nextQ = quests.find((q) => q.id === targetQuestId + 1) || null;
                  setQuestCelebration({
                    questName: targetQuestName,
                    sortOrder: targetQuestId,
                    xpAwarded: xp,
                    score: 100,
                    mastery: 'mastered',
                    unlockedQuest: nextQ
                  });
                }
              }}
            />
          </div>
        )}

        {/* CODE MAZE VIEW (Quest #13 / #22) */}
        {activeTab === 'maze' && (
          <div className="relative z-20 bg-[#0b0910] flex-1 min-h-0 flex flex-col overflow-hidden">
            <CodeMazePuzzle
              key={currentQuest?.id || 13}
              quest={currentQuest}
              onClose={() => setActiveTab('world')}
              onComplete={async (qId, score, res) => {
                sfx.successFanfare();
                const xp = res?.xp_awarded ?? (currentQuest?.xp_reward || 140);
                let nextQ = res?.unlocked_quest || null;
                if (res) {
                  await refreshPlayerData();
                  await loadQuests();
                } else {
                  setPlayerProfile((prev) => ({
                    ...prev,
                    total_xp: prev.total_xp + xp,
                    account_level: Math.floor((prev.total_xp + xp) / 200) + 1,
                  }));
                  setQuests((prev) =>
                    prev.map((q) => {
                      if (Number(q.id) === Number(qId)) return { ...q, progress_status: 'mastered' };
                      if (Number(q.id) === Number(qId) + 1) return { ...q, progress_status: 'available' };
                      return q;
                    })
                  );
                  nextQ = quests.find((q) => Number(q.id) === Number(qId) + 1) || null;
                }
                setQuestCelebration({
                  questName: currentQuest?.name || 'The Lake Automaton',
                  sortOrder: qId,
                  xpAwarded: xp,
                  score: res?.score || score || 100,
                  mastery: res?.mastery || 'mastered',
                  unlockedQuest: nextQ,
                });
                setActiveTab('world');
              }}
            />
          </div>
        )}

        {/* PARSONS CODE PUZZLE VIEW (Quest #14 / #20) */}
        {activeTab === 'parsons' && (
          <div className="relative z-20 bg-[#0b0910] flex-1 min-h-0 flex flex-col overflow-hidden">
            <ParsonsCodePuzzle
              key={currentQuest?.id || 14}
              quest={currentQuest}
              onClose={() => setActiveTab('world')}
              onComplete={async (qId, score, res) => {
                sfx.successFanfare();
                const xp = res?.xp_awarded ?? (currentQuest?.xp_reward || 150);
                let nextQ = res?.unlocked_quest || null;
                if (res) {
                  await refreshPlayerData();
                  await loadQuests();
                } else {
                  setPlayerProfile((prev) => ({
                    ...prev,
                    total_xp: prev.total_xp + xp,
                    account_level: Math.floor((prev.total_xp + xp) / 200) + 1,
                  }));
                  setQuests((prev) =>
                    prev.map((q) => {
                      if (Number(q.id) === Number(qId)) return { ...q, progress_status: 'mastered' };
                      if (Number(q.id) === Number(qId) + 1) return { ...q, progress_status: 'available' };
                      return q;
                    })
                  );
                  nextQ = quests.find((q) => Number(q.id) === Number(qId) + 1) || null;
                }
                setQuestCelebration({
                  questName: currentQuest?.name || 'The Loop Bridge',
                  sortOrder: qId,
                  xpAwarded: xp,
                  score: res?.score || score || 100,
                  mastery: res?.mastery || 'mastered',
                  unlockedQuest: nextQ,
                });
                setActiveTab('world');
              }}
            />
          </div>
        )}

        {/* QUEST JOURNAL VIEW */}
        {activeTab === 'journal' && (
          <div className="relative z-20 bg-[#0b0910] flex-1 min-h-0 p-3 sm:p-4 compact:p-1.5 max-w-5xl compact:max-w-none mx-auto w-full overflow-y-auto compact:overflow-hidden space-y-3 sm:space-y-4 compact:space-y-0 animate-fade-in">
            <div className="flex justify-between items-center compact:hidden">
              <button
                onClick={() => setActiveTab('world')}
                className="rpg-btn rpg-btn-wood px-3.5 py-1.5 font-bold text-[11px] flex items-center gap-2"
              >
                <span>&larr;</span>
                <span>🗺️ Kembali ke World Map</span>
              </button>
            </div>
            <QuestJournalView
              quests={quests}
              currentQuest={currentQuest}
              onClose={() => setActiveTab('world')}
              onSelectQuest={(id) => {
                const chosen = quests.find((q) => Number(q.id) === Number(id));
                if (chosen) setTrackedQuest(chosen);
                selectQuest(id);
                setActiveTab('world');
              }}
            />
          </div>
        )}

        {/* ADMIN CONTENT MANAGER VIEW */}
        {activeTab === 'admin' && (
          <div className="relative z-20 bg-[#0b0910] flex-1 p-4 max-w-5xl mx-auto w-full overflow-y-auto animate-fade-in">
            <AdminContentManager
              quests={quests}
              onQuestCreated={() => loadQuests()}
            />
          </div>
        )}
      </main>

      <ShopModal
        isOpen={showShopModal}
        onClose={() => setShowShopModal(false)}
        logicCoins={logicCoins}
        onPurchaseSuccess={refreshPlayerData}
      />
    </div>
  );
}
