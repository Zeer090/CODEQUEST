import React, { useState } from 'react';
import axios from 'axios';

export default function AdminContentManager({ quests, onQuestCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [questType, setQuestType] = useState('story');
  const [xpReward, setXpReward] = useState(50);
  const [isRequired, setIsRequired] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setMessage(null);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
      const res = await axios.post(`${apiUrl}/admin/quests`, {
        name,
        description,
        quest_type: questType,
        xp_reward: Number(xpReward),
        is_required: isRequired,
        chapter_slug: 'the-awakening'
      });

      setMessage({ type: 'success', text: `Quest "${name}" berhasil ditambahkan ke database!` });
      setName('');
      setDescription('');
      if (onQuestCreated) onQuestCreated();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pixel-box p-5 rounded-lg space-y-6">
      <div className="border-b border-slate-700 pb-3 flex justify-between items-center">
        <div>
          <span className="text-xs bg-purple-500/20 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded font-mono uppercase">
            Content Manager (Admin Portal)
          </span>
          <h2 className="text-lg font-bold text-amber-400 mt-1">Kelola Materi & Quest</h2>
          <p className="text-xs text-slate-400">Tambah dan kelola quest langsung ke database tanpa perlu modifikasi script SQL.</p>
        </div>
      </div>

      {/* Form Tambah Quest */}
      <form onSubmit={handleSubmit} className="bg-slate-900/80 p-4 rounded-lg border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-200">➕ Tambah Quest Baru</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Nama Quest:</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: The Secret Function"
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Tipe Quest:</label>
            <select
              value={questType}
              onChange={(e) => setQuestType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            >
              <option value="story">Story</option>
              <option value="side">Side</option>
              <option value="exploration">Exploration</option>
              <option value="bug_hunter">Bug Hunter</option>
              <option value="creation">Creation</option>
              <option value="challenge">Challenge</option>
              <option value="boss">Boss</option>
              <option value="mastery">Mastery</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-400 mb-1">Deskripsi Singkat:</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tuliskan tujuan instruksi atau konsep coding..."
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Reward XP:</label>
            <input
              type="number"
              min={10}
              max={1000}
              value={xpReward}
              onChange={(e) => setXpReward(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center space-x-2 pt-5">
            <input
              type="checkbox"
              id="isRequired"
              checked={isRequired}
              onChange={(e) => setIsRequired(e.target.checked)}
              className="rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-0"
            />
            <label htmlFor="isRequired" className="text-xs text-slate-300">Quest Wajib (Required)</label>
          </div>
        </div>

        {message && (
          <div className={`p-2.5 rounded text-xs border ${message.type === 'success' ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300' : 'bg-rose-950/60 border-rose-500 text-rose-300'}`}>
            {message.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-xs transition cursor-pointer"
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan Quest ke Database'}
          </button>
        </div>
      </form>

      {/* Tabel Quest Terdaftar */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-300">Daftar Quest Saat Ini ({quests.length})</h3>
        <div className="max-h-60 overflow-y-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900 text-slate-400 font-mono text-[11px] sticky top-0 border-b border-slate-800">
              <tr>
                <th className="p-2.5">No</th>
                <th className="p-2.5">Nama</th>
                <th className="p-2.5">Tipe</th>
                <th className="p-2.5">Status</th>
                <th className="p-2.5 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {quests.map((q, idx) => (
                <tr key={q.id || idx} className="hover:bg-slate-800/40">
                  <td className="p-2.5 font-mono text-slate-400">#{q.sort_order || idx + 1}</td>
                  <td className="p-2.5 font-semibold text-slate-200">{q.name}</td>
                  <td className="p-2.5">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono uppercase">{q.quest_type}</span>
                  </td>
                  <td className="p-2.5">
                    {q.is_required ? (
                      <span className="text-rose-400 text-[10px]">Wajib</span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">Opsional</span>
                    )}
                  </td>
                  <td className="p-2.5 text-right font-mono text-amber-400 font-bold">+{q.xp_reward}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
