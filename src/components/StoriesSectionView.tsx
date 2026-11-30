import React, { useState, useEffect, useMemo } from 'react';
import { Heart, Eye, Calendar, MapPin, PlusCircle, X, LogIn } from 'lucide-react';
import { Story } from '../types';
import { useAuth } from '../contexts/AuthContext';
import {
  createStory,
  likeStoryInFirestore,
  subscribeStories,
} from '../services/api';

import { detectDoxxingContent } from '../utils/chileValidation';

export const StoriesSectionView: React.FC = () => {
  const { user, openAuthModal } = useAuth();

  const [firestoreStories, setFirestoreStories] = useState<Story[]>([]);
  const [activeStory, setActiveStory] = useState<Story | null>(null);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  // New story submission state
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newComuna, setNewComuna] = useState('Castro');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('Masajes, Castro, Vivencias');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeStories(setFirestoreStories);
    return () => unsubscribe();
  }, []);

  const allStories = useMemo(() => firestoreStories, [firestoreStories]);

  const handleLike = async (e: React.MouseEvent, story: Story) => {
    e.stopPropagation();
    if (!story.authorId) return;
    if (!user) {
      openAuthModal();
      return;
    }
    await likeStoryInFirestore(story.id);
    if (activeStory && activeStory.id === story.id) {
      setActiveStory({ ...activeStory, likesCount: activeStory.likesCount + 1 });
    }
  };

  const handleSubmitStory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!user) {
      openAuthModal();
      return;
    }

    if (newTitle.trim().length < 4) {
      setSubmitError('El título debe tener al menos 4 caracteres.');
      return;
    }

    if (newContent.trim().length < 20) {
      setSubmitError('Tu relato debe tener al menos 20 caracteres.');
      return;
    }

    const doxxingWarning = detectDoxxingContent(`${newTitle} ${newContent}`);
    if (doxxingWarning) {
      setSubmitError(doxxingWarning);
      return;
    }

    setIsSubmitting(true);
    try {
      await createStory({
        title: newTitle.trim(),
        author: newAuthor.trim() || user.displayName || 'Escritor Isleño',
        comuna: newComuna,
        content: newContent.trim(),
        tags: newTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setIsSubmitModalOpen(false);
      setNewTitle('');
      setNewContent('');
      setNewAuthor('');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'No se pudo publicar tu relato. Intenta nuevamente.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-8">
      {/* Hero Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-rose-950/40 via-slate-900 to-amber-950/40 p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
              Crónicas & Relatos Chiloé
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Relatos & Experiencias en Chiloé
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Historias compartidas por usuarios y anunciantes sobre encuentros, veladas frente a la
            chimenea y momentos inolvidables en la isla.
          </p>
        </div>

        <button
          onClick={() => {
            setSubmitError(null);
            setIsSubmitModalOpen(true);
          }}
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-semibold text-xs sm:text-sm shadow-xl shadow-rose-950/40 flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          Enviar mi Relato
        </button>
      </div>

      {/* Stories Grid */}
      {allStories.length === 0 ? (
        <div className="bg-[#131115] border border-white/[0.08] rounded-2xl p-10 text-center space-y-3">
          <h2 className="font-editorial text-2xl font-semibold text-[#F5F1EB]">
            Aún no hay relatos publicados
          </h2>
          <p className="text-xs sm:text-sm text-[#A69F96] max-w-md mx-auto">
            Comparte la primera crónica nocturna de la comunidad respetando siempre la privacidad.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {allStories.map((story) => (
          <div
            key={story.id}
            onClick={() => setActiveStory(story)}
            className="group bg-slate-900 border border-slate-800 rounded-3xl p-6 hover:border-rose-500/50 transition-all cursor-pointer flex flex-col justify-between shadow-lg"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                <span className="flex items-center gap-1.5 text-rose-400 font-semibold">
                  <MapPin className="w-3.5 h-3.5" />
                  {story.comuna}, Chiloé
                </span>
                <span className="flex items-center gap-1 text-[11px]">
                  <Calendar className="w-3.5 h-3.5" />
                  {story.date}
                </span>
              </div>

              <h2 className="text-lg font-bold text-white group-hover:text-rose-400 transition-colors mb-2.5">
                {story.title}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3 mb-4">
                {story.excerpt}
              </p>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {story.tags.map((t, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] px-2.5 py-0.5 rounded-lg bg-slate-800 text-slate-400 border border-slate-700/60"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Por: {story.author}</span>

              <div className="flex items-center gap-4 text-slate-400">
                <span className="flex items-center gap-1 text-[11px]">
                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                  {story.readsCount}
                </span>

                <button
                  onClick={(e) => handleLike(e, story)}
                  className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300 transition-colors font-semibold cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                  {story.likesCount}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Reader Modal */}
      {activeStory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 text-slate-100 my-auto max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setActiveStory(null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-slate-800 pb-4 mb-5">
              <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider">
                Relato • {activeStory.comuna}
              </span>
              <h2 className="text-2xl font-extrabold text-white mt-1 pr-6">{activeStory.title}</h2>
              <div className="flex items-center justify-between text-xs text-slate-400 mt-2">
                <span>
                  Autor: <strong className="text-white">{activeStory.author}</strong>
                </span>
                <span>{activeStory.date}</span>
              </div>
            </div>

            <div className="prose prose-invert max-w-none text-sm text-slate-200 leading-relaxed space-y-4 mb-6 whitespace-pre-line">
              {activeStory.content}
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <div className="flex flex-wrap gap-2">
                {activeStory.tags.map((t, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    #{t}
                  </span>
                ))}
              </div>

              <button
                onClick={(e) => handleLike(e, activeStory)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30 font-bold transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                Me gusta ({activeStory.likesCount})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Story Modal */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 text-slate-100 my-auto">
            <button
              onClick={() => setIsSubmitModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-bold text-white mb-2">Enviar tu Relato a RelaxChiloé</h2>
            <p className="text-xs text-slate-400 mb-4">
              Comparte tu experiencia respetando la privacidad y confidencialidad de los
              involucrados.
            </p>

            {!user ? (
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-3">
                <p className="text-xs text-slate-300">
                  Inicia sesión con tu cuenta verificada para publicar tu relato en la comunidad.
                </p>
                <button
                  onClick={openAuthModal}
                  className="px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Ingresar
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitStory} className="space-y-3.5">
                {submitError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                    {submitError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Título del Relato *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    placeholder="Ej: Noche inolvidable en una cabaña frente al canal"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Pseudónimo / Autor
                    </label>
                    <input
                      type="text"
                      placeholder={user.displayName || 'Ej: Isleño_Nocturno'}
                      value={newAuthor}
                      onChange={(e) => setNewAuthor(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Comuna de Chiloé
                    </label>
                    <select
                      value={newComuna}
                      onChange={(e) => setNewComuna(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      <option value="Castro">Castro</option>
                      <option value="Ancud">Ancud</option>
                      <option value="Quellón">Quellón</option>
                      <option value="Dalcahue">Dalcahue</option>
                      <option value="Chonchi">Chonchi</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Tu Historia * (mín. 20 caracteres)
                  </label>
                  <textarea
                    rows={5}
                    required
                    minLength={20}
                    placeholder="Escribe tu vivencia con detalle..."
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Etiquetas (Separadas por comas)
                  </label>
                  <input
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSubmitModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? 'Publicando...' : 'Publicar Historia'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
