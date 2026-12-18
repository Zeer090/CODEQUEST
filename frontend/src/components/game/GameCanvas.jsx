import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import LogicForestScene from '../../game/scenes/LogicForestScene';
import LogicForestDeepScene from '../../game/scenes/LogicForestDeepScene';
import ArcaneCitadelScene from '../../game/scenes/ArcaneCitadelScene';
import { eventBridge } from '../../game/events/EventBridge';

export default function GameCanvas({ quests, isWorldActive = true, onNpcInteract, onObjectInteract }) {
  const gameContainerRef = useRef(null);
  const gameInstanceRef = useRef(null);
  const questsRef = useRef(quests);
  const isWorldActiveRef = useRef(isWorldActive);

  useEffect(() => {
    isWorldActiveRef.current = isWorldActive;
    if (isWorldActive) {
      // Wait briefly for Android soft keyboard to close before refreshing Phaser ScaleManager
      const t1 = setTimeout(() => {
        try {
          const g = gameInstanceRef.current;
          if (g && g.scale && !g.isDestroyed) g.scale.refresh();
        } catch {}
      }, 120);
      const t2 = setTimeout(() => {
        try {
          const g = gameInstanceRef.current;
          if (g && g.scale && !g.isDestroyed) g.scale.refresh();
        } catch {}
      }, 380);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [isWorldActive]);

  // Sync quests with Phaser whenever quests state changes
  useEffect(() => {
    questsRef.current = quests;
    if (quests && quests.length > 0) {
      eventBridge.emit('quests-updated', quests);
    }
  }, [quests]);

  // Re-sync quests whenever a Phaser scene finishes create() (e.g., switching Map 1 <-> Map 2)
  useEffect(() => {
    const unsubReady = eventBridge.on('game-ready', () => {
      if (questsRef.current && questsRef.current.length > 0) {
        eventBridge.emit('quests-updated', questsRef.current);
      }
    });
    return () => unsubReady();
  }, []);

  useEffect(() => {
    if (!gameContainerRef.current) return;

    const config = {
      type: Phaser.AUTO,
      parent: gameContainerRef.current,
      width: 1280,
      height: 720,
      backgroundColor: '#07050c',
      audio: {
        noAudio: true, // Audio ditangani oleh soundEngine.js (mencegah error AudioContext saat unmount/visibility)
      },
      render: {
        pixelArt: true,
        roundPixels: true,
        antialias: false,
        antialiasGL: false,
        failIfMajorPerformanceCaveat: false,
      },
      input: {
        keyboard: {
          target: window,
          capture: false, // Don't block global inputs when typing code
        }
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { y: 0 },
          debug: false
        }
      },
      scale: {
        mode: Phaser.Scale.EXPAND,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 1280,
        height: 720,
      },
      scene: [LogicForestScene, LogicForestDeepScene, ArcaneCitadelScene]
    };

    const game = new Phaser.Game(config);
    gameInstanceRef.current = game;

    // Ensure Phaser refreshes size after Android WebView rotation / layout settle,
    // while ignoring tiny heights caused by the Android soft keyboard in CodeLab/Maze/Boss
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && gameContainerRef.current) {
      ro = new ResizeObserver((entries) => {
        try {
          if (!isWorldActiveRef.current) return;
          const rect = entries?.[0]?.contentRect;
          if (rect && (rect.height < 200 || rect.width < 240)) return;
          if (game && game.scale && !game.isDestroyed) {
            game.scale.refresh();
          }
        } catch {}
      });
      ro.observe(gameContainerRef.current);
    }

    const refreshTimer = setTimeout(() => {
      try {
        if (game && game.scale && !game.isDestroyed) {
          game.scale.refresh();
        }
      } catch {}
    }, 350);

    return () => {
      clearTimeout(refreshTimer);
      if (ro) ro.disconnect();
      game.destroy(true);
    };
  }, []);

  return (
    <div className="absolute inset-0 bg-[#07050c] overflow-hidden select-none">
      <div
        ref={gameContainerRef}
        style={{ imageRendering: 'pixelated' }}
        className="w-full h-full [&_canvas]:!pixelated [&_canvas]:!block"
      />
    </div>
  );
}
