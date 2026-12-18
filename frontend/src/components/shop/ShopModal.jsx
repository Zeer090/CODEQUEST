import React, { useState, useEffect } from 'react';
import { questService } from '../../services/api';
import { sfx } from '../../utils/soundEngine';

const ITEM_ICONS = {
  'healing-potion': '/assets/items/healing_potion.png',
  'code-shield': '/assets/items/code_shield.png',
  'logic-badge': '/assets/items/logic_knight_badge.png',
  'logic-knight-badge': '/assets/items/logic_knight_badge.png',
};

export default function ShopModal({ isOpen, onClose, logicCoins, onPurchaseSuccess }) {
  const [items, setItems] = useState([]);
  const [coins, setCoins] = useState(logicCoins ?? 0);
  const [loading, setLoading] = useState(false);
  const [buyingSlug, setBuyingSlug] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setCoins(logicCoins ?? 0);
  }, [logicCoins]);

  useEffect(() => {
    if (!isOpen) return;
    setFeedback(null);
    loadItems();
  }, [isOpen]);

  const loadItems = async () => {
    setLoading(true);
    try {
      const res = await questService.getShopItems();
      setItems(res.items || []);
      if (typeof res.logic_coins === 'number') setCoins(res.logic_coins);
    } catch {
      setFeedback({ type: 'error', text: 'Gagal memuat daftar barang Toko Silas.' });
    } finally {
      setLoading(false);
    }
  };

  const handleBuy = async (item) => {
    if (buyingSlug) return;
    setBuyingSlug(item.slug);
    setFeedback(null);
    try {
      const res = await questService.buyShopItem(item.slug);
      sfx.successFanfare();
      setCoins(res.logic_coins);
      setFeedback({ type: 'success', text: res.message || `Berhasil membeli ${item.name}!` });
      await loadItems();
      if (onPurchaseSuccess) await onPurchaseSuccess();
    } catch (err) {
      sfx.errorBuzz();
      const msg = err?.response?.data?.message || 'Koin Logika tidak mencukupi atau gagal membeli.';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setBuyingSlug(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 select-none overflow-hidden">
      <div className="w-full max-w-2xl compact:max-w-3xl max-h-[94dvh] flex flex-col rpg-panel overflow-hidden text-[#f6efe2]">
        {/* Carved Wood Shop Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 sm:px-5 sm:py-4 compact:px-3 compact:py-1.5 rpg-wood-bar shrink-0">
          <div className="flex items-center gap-3 compact:gap-2">
            <div className="w-11 h-11 compact:w-7 compact:h-7 rpg-portrait flex items-center justify-center text-xl compact:text-sm">
              🛍️
            </div>
            <div>
              <h2 className="text-sm sm:text-base compact:text-xs font-pixel font-bold text-[#fde047]">
                ✦ TOKO PERLENGKAPAN SILAS
              </h2>
              <p className="text-[11px] compact:hidden text-[#ebd9b8]">Belanjakan Koin Logika tanpa mengurangi Level XP-mu!</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3 py-1.5 rpg-subpanel border-[#cfa044] flex items-center gap-2">
              <span>🪙</span>
              <span className="text-xs font-pixel font-bold text-[#fde047]">{coins} KOIN</span>
            </div>
            <button
              onClick={onClose}
              className="rpg-btn rpg-btn-wood px-2.5 py-1.5 text-xs font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mx-5 mt-4 px-3.5 py-2.5 rounded-sm text-xs font-bold flex items-center gap-2 border ${
              feedback.type === 'success'
                ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                : 'bg-rose-950/80 border-rose-500 text-rose-300'
            }`}
          >
            {feedback.type === 'success' ? '✓' : '⚠️'} {feedback.text}
          </div>
        )}

        {/* Item Wares (3-column single screen on compact mobile landscape!) */}
        <div className="p-3 sm:p-5 compact:p-2 space-y-2.5 sm:space-y-3 compact:space-y-0 compact:grid compact:grid-cols-3 compact:gap-2 flex-1 min-h-0 overflow-y-auto compact:overflow-hidden">
          {loading && items.length === 0 ? (
            <div className="text-center py-8 compact:col-span-3 text-xs font-pixel text-[#c4b293]">MEMUAT PERSEDIAAN TOKO...</div>
          ) : (
            items.map((item) => {
              const canAfford = coins >= item.price;
              const isEquipOwned = !item.stackable && item.owned_qty > 0;

              return (
                <div
                  key={item.slug}
                  className="flex flex-col sm:flex-row compact:flex-col sm:items-center compact:items-stretch justify-between gap-3 compact:gap-1.5 p-4 compact:p-2 rpg-subpanel"
                >
                  <div className="flex items-start compact:flex-col compact:items-center compact:text-center gap-3.5 compact:gap-1">
                    <div className="w-12 h-12 compact:w-9 compact:h-9 rpg-portrait flex items-center justify-center text-2xl compact:text-lg shrink-0">
                      {ITEM_ICONS[item.slug] ? (
                        <img
                          src={ITEM_ICONS[item.slug]}
                          alt={item.name}
                          style={{ imageRendering: 'pixelated' }}
                          className="w-9 h-9 compact:w-7 compact:h-7 object-contain"
                        />
                      ) : (
                        item.icon || '📦'
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap compact:justify-center items-center gap-2 compact:gap-1">
                        <span className="font-pixel font-bold text-xs sm:text-sm compact:text-[10px] text-[#fef3c7]">{item.name}</span>
                        <span className="compact:hidden text-[9px] font-pixel px-2 py-0.5 bg-[#2a1f36] text-[#c4b5fd] border border-[#7c3aed]/50 uppercase rounded-sm">
                          {item.rarity}
                        </span>
                        {item.owned_qty > 0 && (
                          <span className="text-[10px] compact:text-[8px] font-pixel px-2 compact:px-1 py-0.5 bg-emerald-950 text-emerald-300 border border-emerald-600/60 rounded-sm">
                            🎒 {item.owned_qty}
                          </span>
                        )}
                      </div>
                      <p className="text-xs compact:text-[9px] text-[#c4b293] mt-1 compact:mt-0.5 leading-relaxed compact:leading-tight compact:line-clamp-2">{item.description}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleBuy(item)}
                    disabled={!canAfford || isEquipOwned || buyingSlug === item.slug}
                    className={`rpg-btn px-4 py-2 compact:px-2 compact:py-1 text-[11px] compact:text-[9px] font-bold shrink-0 ${
                      isEquipOwned
                        ? 'rpg-btn-emerald opacity-80 cursor-default'
                        : canAfford
                        ? 'rpg-btn-gold'
                        : 'rpg-btn-wood'
                    }`}
                  >
                    {isEquipOwned
                      ? '✓ DIMILIKI'
                      : buyingSlug === item.slug
                      ? 'MEMBELI...'
                      : `BELI (${item.price} 🪙)`}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Tip */}
        <div className="px-5 py-3 compact:px-3 compact:py-1.5 bg-[#0f0b17] border-t-2 border-[#4d3b2a] text-[11px] compact:text-[9px] text-[#c4b293] flex items-center gap-2 shrink-0">
          <span>❤️</span>
          <span>
            <strong className="text-[#fef3c7]">Bar HP</strong> muncul saat bertarung di{' '}
            <strong className="text-[#fde047]">Boss Arena (Misi #11, #18 &amp; #24)</strong>. Item otomatis aktif di pertarungan!
          </span>
        </div>
      </div>
    </div>
  );
}
