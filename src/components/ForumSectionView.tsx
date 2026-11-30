import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  AlertTriangle,
  Pin,
  Clock,
  Eye,
  PlusCircle,
  Send,
  X,
  Search,
  LogIn,
  ShieldAlert,
  Flag,
} from 'lucide-react';
import { ForumReply, ForumTopic } from '../types';
import { useAuth } from '../contexts/AuthContext';
import {
  addForumReply,
  createForumTopic,
  subscribeForumReplies,
  subscribeForumTopics,
} from '../services/api';
import { detectDoxxingContent } from '../utils/chileValidation';
import { ReportModal } from './ReportModal';

interface ForumSectionViewProps {
  onNotify?: (msg: string) => void;
}

export const ForumSectionView: React.FC<ForumSectionViewProps> = ({ onNotify }) => {
  const { user, isAdmin, openAuthModal } = useAuth();

  const [firestoreTopics, setFirestoreTopics] = useState<ForumTopic[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [activeTopic, setActiveTopic] = useState<ForumTopic | null>(null);
  const [liveReplies, setLiveReplies] = useState<ForumReply[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewTopicModalOpen, setIsNewTopicModalOpen] = useState(false);

  // New reply form state
  const [newReplyText, setNewReplyText] = useState('');
  const [newReplyAuthor, setNewReplyAuthor] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  // Shared ReportModal state
  const [isTopicReportOpen, setIsTopicReportOpen] = useState(false);

  // New topic form state
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCat, setNewCat] = useState<'experiencias' | 'seguridad' | 'preguntas' | 'lista_negra'>(
    'experiencias'
  );
  const [newAuthor, setNewAuthor] = useState('');
  const [newComuna, setNewComuna] = useState('Castro (Centro)');
  const [topicBusy, setTopicBusy] = useState(false);
  const [topicError, setTopicError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeForumTopics(setFirestoreTopics);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    setLiveReplies([]);
    setReplyError(null);
    setIsTopicReportOpen(false);
    if (!activeTopic || !activeTopic.authorId) return;
    const unsubscribe = subscribeForumReplies(activeTopic.id, setLiveReplies);
    return () => unsubscribe();
  }, [activeTopic?.id, activeTopic?.authorId]);

  // Escape dismissal for forum modals
  useEffect(() => {
    if (!activeTopic && !isNewTopicModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isTopicReportOpen) {
        if (isNewTopicModalOpen) setIsNewTopicModalOpen(false);
        else if (activeTopic) setActiveTopic(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTopic, isNewTopicModalOpen, isTopicReportOpen]);

  const allTopics = useMemo(() => firestoreTopics, [firestoreTopics]);

  const filteredTopics = useMemo(() => {
    return allTopics.filter((t) => {
      if (selectedCategory !== 'todos' && t.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.content.toLowerCase().includes(q) ||
          t.author.toLowerCase().includes(q) ||
          t.comuna.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allTopics, selectedCategory, searchQuery]);

  const handleAddReply = async (e: React.FormEvent) => {
    e.preventDefault();
    setReplyError(null);
    if (!activeTopic || !activeTopic.authorId) return;

    if (!user) {
      openAuthModal();
      return;
    }

    if (newReplyText.trim().length < 2) {
      setReplyError('Escribe una respuesta más completa.');
      return;
    }

    const doxxingAlert = detectDoxxingContent(newReplyText);
    if (doxxingAlert) {
      setReplyError(doxxingAlert);
      return;
    }

    setReplyBusy(true);
    try {
      await addForumReply(
        activeTopic.id,
        newReplyAuthor.trim() || user.displayName || 'Usuario Chiloé',
        newReplyText.trim(),
        isAdmin
      );
      setNewReplyText('');
      setNewReplyAuthor('');
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : 'No se pudo enviar tu respuesta. Intenta nuevamente.'
      );
    } finally {
      setReplyBusy(false);
    }
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setTopicError(null);

    if (!user) {
      openAuthModal();
      return;
    }

    if (newTitle.trim().length < 4) {
      setTopicError('El título debe tener al menos 4 caracteres.');
      return;
    }
    if (newContent.trim().length < 10) {
      setTopicError('El contenido debe tener al menos 10 caracteres.');
      return;
    }

    const doxxingAlert = detectDoxxingContent(`${newTitle} ${newContent}`);
    if (doxxingAlert) {
      setTopicError(doxxingAlert);
      return;
    }

    setTopicBusy(true);
    try {
      await createForumTopic({
        title: newTitle.trim(),
        category: newCat,
        author: newAuthor.trim() || user.displayName || 'Vecino Chiloé',
        comuna: newComuna,
        content: newContent.trim(),
      });
      setIsNewTopicModalOpen(false);
      setNewTitle('');
      setNewContent('');
      setNewAuthor('');
      if (onNotify) onNotify('Tema publicado en la comunidad.');
    } catch (err) {
      setTopicError(
        err instanceof Error ? err.message : 'No se pudo publicar el tema en el servidor.'
      );
    } finally {
      setTopicBusy(false);
    }
  };

  const activeReplies = activeTopic?.authorId ? liveReplies : activeTopic?.replies || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-14 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#131115] p-6 sm:p-8 rounded-2xl border border-white/[0.08]">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D4AF37]">
            Comunidad Moderada · Archipiélago de Chiloé
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F1EB]">
            Foro & Alertas de Seguridad
          </h1>
          <p className="text-xs sm:text-sm text-[#A69F96] max-w-2xl">
            Experiencias verificadas, recomendaciones de alojamientos discretos y avisos preventivos
            de seguridad.
          </p>
        </div>

        <button
          onClick={() => {
            setTopicError(null);
            setIsNewTopicModalOpen(true);
          }}
          className="px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          Crear Nuevo Tema
        </button>
      </div>

      {/* Anti-Doxxing Legal Policy Banner */}
      <div className="p-4 rounded-xl bg-[#9F1239]/15 border border-[#9F1239]/40 flex items-start gap-3 text-xs text-rose-200">
        <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Política Anti-Doxxing (Leyes 19.628 y 21.719):</strong> Está estrictamente
          prohibido publicar nombres reales, RUTs, direcciones privadas, correos electrónicos,
          teléfonos personales o fotos privadas de terceros. Los mensajes con datos personales son
          bloqueados automáticamente y pueden derivar en suspensión permanente.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'todos', label: 'Todos los Temas' },
            { id: 'lista_negra', label: 'Alertas de Seguridad' },
            { id: 'experiencias', label: 'Experiencias' },
            { id: 'seguridad', label: 'Prevención' },
            { id: 'preguntas', label: 'Preguntas' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#D4AF37] text-[#09080A] font-semibold'
                  : 'bg-[#131115] text-[#A69F96] hover:text-white border border-white/[0.08]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-[#A69F96] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar tema o comuna..."
            className="w-full bg-[#131115] border border-white/[0.08] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-[#A69F96] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
      </div>

      {/* Topics List */}
      <div className="bg-[#131115] border border-white/[0.08] rounded-2xl overflow-hidden">
        {filteredTopics.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#F5F1EB]">
              Aún no hay temas publicados en esta categoría
            </p>
            <p className="text-xs text-[#A69F96] max-w-md mx-auto">
              Sé la primera persona en abrir un hilo de experiencias, recomendaciones o prevención
              en Chiloé.
            </p>
          </div>
        ) : (
        <div className="divide-y divide-white/[0.06]">
          {filteredTopics.map((topic) => (
            <div
              key={topic.id}
              onClick={() => setActiveTopic(topic)}
              className="p-4 sm:p-5 hover:bg-white/[0.03] transition-colors cursor-pointer flex items-start justify-between gap-4 group"
            >
              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                    topic.category === 'lista_negra'
                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      : topic.isPinned
                      ? 'bg-[#D4AF37]/15 text-[#D4AF37] border-[#D4AF37]/30'
                      : 'bg-[#1A171D] text-[#A69F96] border-white/[0.06]'
                  }`}
                >
                  {topic.category === 'lista_negra' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : topic.isPinned ? (
                    <Pin className="w-4 h-4" />
                  ) : (
                    <MessageSquare className="w-4 h-4" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    {topic.isPinned && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                        Fijado ·
                      </span>
                    )}
                    <h3 className="text-sm font-semibold text-[#F5F1EB] group-hover:text-[#E5C668] transition-colors">
                      {topic.title}
                    </h3>
                  </div>

                  <p className="text-xs text-[#A69F96] line-clamp-1 mb-2">{topic.content}</p>

                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[#7E7870]">
                    <span className="text-[#D6CFC6] font-medium">{topic.author}</span>
                    <span>·</span>
                    <span className="text-[#E5C668]">{topic.comuna}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {topic.lastActivity}
                    </span>
                  </div>
                </div>
              </div>

              <div className="hidden sm:flex flex-col items-end justify-center shrink-0 text-xs text-[#A69F96] tabular-nums">
                <div className="flex items-center gap-1 font-semibold text-[#F5F1EB] mb-0.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{topic.repliesCount}</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-[#7E7870]">
                  <Eye className="w-3 h-3" />
                  <span>{topic.viewsCount.toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {/* Topic Detail Modal */}
      {activeTopic && (
        <div
          onClick={() => setActiveTopic(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl bg-[#131115] border border-white/[0.1] rounded-2xl shadow-2xl p-6 sm:p-8 text-[#F5F1EB] my-auto max-h-[92vh] flex flex-col"
          >
            <button
              onClick={() => setActiveTopic(null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#A69F96] hover:text-white transition-colors cursor-pointer"
              aria-label="Cerrar tema"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-white/[0.08] pb-4 mb-4 shrink-0">
              <div className="flex items-center justify-between gap-2 pr-10 mb-2">
                <div className="flex items-center gap-2 text-[11px] text-[#D4AF37] uppercase tracking-wider font-semibold">
                  <span>{activeTopic.category}</span>
                  <span>·</span>
                  <span className="text-[#A69F96] normal-case">{activeTopic.comuna}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTopicReportOpen(true)}
                  className="text-[11px] text-[#A69F96] hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Flag className="w-3 h-3" />
                  Reportar tema
                </button>
              </div>
              <h2 className="font-editorial text-2xl font-semibold text-white pr-8">
                {activeTopic.title}
              </h2>
              <div className="text-xs text-[#A69F96] mt-1">
                Iniciado por <strong className="text-[#F5F1EB]">{activeTopic.author}</strong> ·{' '}
                {activeTopic.lastActivity}
              </div>
            </div>

            <div className="bg-[#09080A] p-4 rounded-xl border border-white/[0.06] text-sm text-[#D6CFC6] leading-relaxed mb-5 shrink-0 whitespace-pre-line">
              {activeTopic.content}
            </div>

            {/* Replies List */}
            <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A69F96]">
                Respuestas ({activeReplies.length})
              </h4>

              {activeReplies.length === 0 && (
                <p className="text-xs text-[#7E7870] py-3">
                  Aún no hay respuestas en este tema. Sé el primero en participar.
                </p>
              )}

              {activeReplies.map((rep) => (
                <div
                  key={rep.id}
                  className="bg-[#09080A]/70 p-3.5 rounded-xl border border-white/[0.06] text-xs"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-white flex items-center gap-1.5">
                      {rep.author}
                      {rep.isModerator && (
                        <span className="text-[10px] text-[#D4AF37]">· Moderación</span>
                      )}
                    </span>
                    <span className="text-[10px] text-[#7E7870]">{rep.date}</span>
                  </div>
                  <p className="text-[#D6CFC6] leading-relaxed">{rep.content}</p>
                </div>
              ))}
            </div>

            {/* Reply Form */}
            {!activeTopic.authorId ? (
              <div className="pt-3 border-t border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#A69F96]">
                <span>
                  Guía informativa fija. Para debatir en vivo con la comunidad, abre un nuevo tema.
                </span>
                <button
                  onClick={() => {
                    setActiveTopic(null);
                    setIsNewTopicModalOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] text-[#09080A] font-semibold shrink-0 cursor-pointer"
                >
                  Abrir Tema Nuevo
                </button>
              </div>
            ) : !user ? (
              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3 text-xs">
                <span className="text-[#A69F96]">
                  Inicia sesión con tu cuenta verificada para responder en este hilo.
                </span>
                <button
                  onClick={openAuthModal}
                  className="px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Ingresar
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleAddReply}
                className="pt-3 border-t border-white/[0.08] shrink-0 space-y-2"
              >
                {replyError && <p className="text-[11px] text-rose-400">{replyError}</p>}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder={user.displayName || 'Tu apodo...'}
                    value={newReplyAuthor}
                    onChange={(e) => setNewReplyAuthor(e.target.value)}
                    className="sm:w-1/3 bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="Escribe tu respuesta (sin RUTs, teléfonos ni nombres reales)..."
                    value={newReplyText}
                    onChange={(e) => setNewReplyText(e.target.value)}
                    className="flex-1 bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={replyBusy}
                    className="px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {replyBusy ? 'Enviando...' : 'Responder'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Create New Topic Modal */}
      {isNewTopicModalOpen && (
        <div
          onClick={() => setIsNewTopicModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-[#131115] border border-white/[0.1] rounded-2xl shadow-2xl p-6 sm:p-8 text-[#F5F1EB] my-auto"
          >
            <button
              onClick={() => setIsNewTopicModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[#A69F96] hover:text-white transition-colors cursor-pointer"
              aria-label="Cerrar creación de tema"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="font-editorial text-2xl font-semibold text-white mb-1">
              Publicar Tema en el Foro
            </h2>
            <p className="text-xs text-[#A69F96] mb-4">
              Respeta la política anti-doxxing: nunca publiques datos personales, RUTs ni teléfonos
              privados.
            </p>

            {!user ? (
              <div className="p-5 rounded-xl bg-[#09080A] border border-white/[0.08] text-center space-y-3">
                <p className="text-xs text-[#D6CFC6]">
                  Inicia sesión con tu cuenta verificada para crear un tema en la comunidad.
                </p>
                <button
                  onClick={openAuthModal}
                  className="px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Ingresar
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateTopic} className="space-y-3.5">
                {topicError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">
                    {topicError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                    Categoría del Tema
                  </label>
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as ForumTopic['category'])}
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="experiencias">Experiencias y Reseñas</option>
                    <option value="lista_negra">Alerta Preventiva de Estafas</option>
                    <option value="seguridad">Consejos de Seguridad</option>
                    <option value="preguntas">Preguntas Frecuentes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                    Título del Tema *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    placeholder="Ej: Recomendación de cabañas discretas cerca de Dalcahue"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                      Tu Apodo / Nick
                    </label>
                    <input
                      type="text"
                      placeholder={user.displayName || 'Ej: ViajeroChilote'}
                      value={newAuthor}
                      onChange={(e) => setNewAuthor(e.target.value)}
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#D6CFC6] mb-1">Comuna</label>
                    <select
                      value={newComuna}
                      onChange={(e) => setNewComuna(e.target.value)}
                      className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      <option value="Castro (Centro)">Castro</option>
                      <option value="Ancud">Ancud</option>
                      <option value="Quellón">Quellón</option>
                      <option value="Dalcahue">Dalcahue</option>
                      <option value="Chonchi">Chonchi</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D6CFC6] mb-1">
                    Mensaje / Contenido *
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={10}
                    placeholder="Escribe los detalles de tu consulta o alerta (sin exponer datos personales)..."
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    className="w-full bg-[#09080A] border border-white/10 rounded-lg px-3 py-2 text-xs text-white resize-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNewTopicModalOpen(false)}
                    className="px-4 py-2 rounded-lg bg-[#1A171D] text-[#D6CFC6] text-xs font-medium cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={topicBusy}
                    className="px-6 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E5C668] text-[#09080A] text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {topicBusy ? 'Publicando...' : 'Publicar en el Foro'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Shared Report Modal for Anti-Doxxing Topic Reporting */}
      {activeTopic && (
        <ReportModal
          isOpen={isTopicReportOpen}
          onClose={() => setIsTopicReportOpen(false)}
          targetId={activeTopic.authorId ? activeTopic.id : 'general'}
          targetName={activeTopic.title}
          targetType="forum_topic"
          defaultReason="doxxing"
          onSubmitted={(msg) => {
            if (onNotify) onNotify(msg);
          }}
        />
      )}
    </div>
  );
};
