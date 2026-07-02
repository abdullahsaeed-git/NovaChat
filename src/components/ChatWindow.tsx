import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useStore } from '../services/store';
import type { Message } from '../types';
import {MessageStatus,MessageType} from "../types"
import { 
    Send, Search, MoreVertical, Paperclip, Copy, Trash2, Forward, CheckCheck, 
    Reply, X, User as UserIcon, ShieldAlert, CheckSquare, Square, Info, 
    Edit2, Ban, ShieldCheck, UserPlus, ChevronLeft, Eraser, Clock, ArrowLeft,
    ChevronDown, CornerUpLeft, Lock, ChevronUp
} from 'lucide-react';

interface ChatWindowProps {
  chatId: string;
  onBack: () => void;
  onViewProfile: (userId: string) => void;
  onOpenAlias: () => void;
  onDeleteChat: () => void;
  onToggleBlock: () => void;
  onForward: (msgIds: string[]) => void;
  onOpenCopyOptions: (msgIds: string[]) => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ 
    chatId, onBack, onViewProfile, onOpenAlias, onDeleteChat, onToggleBlock, onForward, onOpenCopyOptions
}) => {
  const { 
      chats, currentUser, users, sendMessage, deleteMessage, 
      markChatAsRead, getConnection, getDisplayName, getBlockStatus, handleRequest
  } = useStore();

  const chat = chats.find(c => c.id === chatId);
  const otherId = chat ? chat.participants.find(p => p !== currentUser?.id) : chatId;
  const otherUser = users.find(u => u.id === otherId);
  const connection = getConnection(otherId || '');
  const blockStatus = getBlockStatus(otherId || '');

  const [text, setText] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  
  // Selection & Context Menu
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, messageId: string, isSender: boolean, canCopy: boolean } | null>(null);

  // Unread handling
  const [firstUnreadId, setFirstUnreadId] = useState<string | null>(null);
  const [initialUnreadCount, setInitialUnreadCount] = useState(0);

  const endRef = useRef<HTMLDivElement>(null);
  const unreadRef = useRef<HTMLDivElement>(null);

  // Filter messages not deleted for me
  const messages = useMemo(() => {
    return chat ? chat.messages.filter(m => !m.deletedBy.includes(currentUser?.id || '')) : [];
  }, [chat?.messages, currentUser?.id]);

  // Initial setup for unreads when chat changes
  useEffect(() => {
    if (chat && currentUser) {
     // Old: const unreadMsgs = messages.filter(m => m.receiverId === currentUser.id && m.status !== MessageStatus.READ);
// New:
const unreadMsgs = messages.filter(m => m.senderId !== currentUser.id && m.status !== MessageStatus.READ);
        if (unreadMsgs.length > 0) {
        setFirstUnreadId(unreadMsgs[0].id);
        setInitialUnreadCount(unreadMsgs.length);
      } else {
        setFirstUnreadId(null);
        setInitialUnreadCount(0);
      }
    }
  }, [chatId]); // Only run when the chat itself changes

  // Mark as read and handle scrolling
  useEffect(() => {
    if (chatId) {
      // Small delay to allow initial scroll to target the unread ref if it exists
      const timer = setTimeout(() => {
        if (firstUnreadId && unreadRef.current) {
          unreadRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          endRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
        markChatAsRead(chatId);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [chatId, firstUnreadId]);

  // Scroll to bottom on new messages (if not initially targeting unreads)
  useEffect(() => {
    if (!firstUnreadId || messages[messages.length - 1]?.senderId === currentUser?.id) {
       endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  useEffect(() => {
      if (!selectionMode) {
          setSelectedIds([]);
      }
      setMenuOpen(false);
      setContextMenu(null);
  }, [chatId, selectionMode]);

  if (!otherUser || !currentUser) return <div className="flex-1 flex items-center justify-center text-slate-400">Loading...</div>;

  const filteredMessages = messages.filter(m => {
      if (searchText) return m.content.toLowerCase().includes(searchText.toLowerCase());
      if (blockStatus.amIBlocker && m.senderId === otherId && m.timestamp > blockStatus.blockTimestamp && !m.isEntertained) return false;
      return true;
  });

  const handleSend = () => {
      if (text.trim()) {
          sendMessage(chatId, text);
          setText('');
          // Clear firstUnreadId when sending a new message to resume normal scroll-to-bottom
          setFirstUnreadId(null);
      }
  };

  const toggleSelect = (id: string) => {
      if (selectionMode) {
          setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
      }
  };

  const startSelect = (id: string) => {
      setSelectionMode(true);
      setSelectedIds([id]);
      setMenuOpen(false);
      setContextMenu(null);
  };

  const handleBulkDelete = (forEveryone: boolean) => {
      selectedIds.forEach(id => deleteMessage(chatId, id, forEveryone));
      setSelectionMode(false);
      setSelectedIds([]);
      setDeleteConfirm(false);
  };
  
  const handleSingleDelete = (msgId: string, forEveryone: boolean) => {
      deleteMessage(chatId, msgId, forEveryone);
      setContextMenu(null);
  };

  const handleContextMenu = (e: React.MouseEvent, msgId: string, isSender: boolean) => {
      e.preventDefault();
      if (selectionMode) return;
      
      const msg = chat?.messages.find(m => m.id === msgId);
      const sender = users.find(u => u.id === msg?.senderId);
      const canCopy = isSender || !sender?.preventForwardCopy;

      setContextMenu({ x: e.clientX, y: e.clientY, messageId: msgId, isSender, canCopy });
  };
  
  const handleCopy = (content: string) => {
      navigator.clipboard.writeText(content);
      setContextMenu(null);
  };

  const isRestricted = blockStatus.amIBlocker || (blockStatus.isMeBlocked && blockStatus.showOtherSide);
  const isPending = connection?.status === 'pending';

  const anyProtectedSelected = selectedIds.some(id => {
      const msg = chat?.messages.find(m => m.id === id);
      const sender = users.find(u => u.id === msg?.senderId);
      return msg?.senderId !== currentUser.id && sender?.preventForwardCopy;
  });

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 relative transition-colors duration-200">
      {/* HEADER */}
      <header className="flex items-center justify-between px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 h-[80px]">
        {selectionMode ? (
            <div className="flex items-center justify-between w-full animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center gap-4">
                    <button onClick={() => { setSelectionMode(false); setSelectedIds([]); setDeleteConfirm(false); }} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-slate-400"><X size={24} /></button>
                    <span className={`text-lg font-black ${deleteConfirm ? 'text-rose-600' : 'text-slate-800 dark:text-white'}`}>
                        {deleteConfirm ? `Delete ${selectedIds.length}?` : `${selectedIds.length} Selected`}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {!deleteConfirm ? (
                        <>
                            <button 
                                onClick={() => !anyProtectedSelected && onOpenCopyOptions(selectedIds)} 
                                disabled={selectedIds.length === 0 || anyProtectedSelected} 
                                className={`p-3 rounded-2xl transition-all ${anyProtectedSelected ? 'bg-slate-100 dark:bg-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed' : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30'}`} 
                                title={anyProtectedSelected ? "Selection contains restricted content" : "Copy selection"}
                            >
                                {anyProtectedSelected ? <Lock size={20} className="text-rose-500" /> : <Copy size={20} />}
                            </button>
                            <button 
                                onClick={() => !anyProtectedSelected && onForward(selectedIds)} 
                                disabled={selectedIds.length === 0 || anyProtectedSelected} 
                                className={`p-3 rounded-2xl transition-all ${anyProtectedSelected ? 'bg-slate-100 dark:bg-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed' : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 disabled:opacity-30'}`}
                                title={anyProtectedSelected ? "Selection contains restricted content" : "Forward selection"}
                            >
                                <Forward size={20} />
                            </button>
                            <button onClick={() => setDeleteConfirm(true)} disabled={selectedIds.length === 0} className="p-3 bg-rose-50 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400 rounded-2xl hover:bg-rose-100 dark:hover:bg-rose-900/50 disabled:opacity-30 transition-all" title="Delete selection"><Trash2 size={20} /></button>
                        </>
                    ) : (
                        <>
                            <button onClick={() => handleBulkDelete(false)} className="px-4 py-2 text-xs font-black bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl uppercase">Just Me</button>
                            {selectedIds.every(id => chat?.messages.find(m => m.id === id)?.senderId === currentUser.id) && (
                                <button onClick={() => handleBulkDelete(true)} className="px-4 py-2 text-xs font-black bg-rose-500 text-white rounded-xl shadow-lg shadow-rose-100 uppercase">Both</button>
                            )}
                            <button onClick={() => setDeleteConfirm(false)} className="p-2 text-slate-400"><ChevronLeft size={20} /></button>
                        </>
                    )}
                </div>
            </div>
        ) : searchOpen ? (
            <div className="flex items-center w-full animate-in fade-in">
                <div className="flex-1 flex items-center bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-2xl border border-slate-100 dark:border-slate-700 focus-within:border-indigo-200 dark:focus-within:border-indigo-800 transition-all">
                    <Search className="text-slate-400 mr-2" size={18} />
                    <input autoFocus type="text" value={searchText} onChange={e => setSearchText(e.target.value)} placeholder="Search..." className="flex-1 bg-transparent border-none outline-none text-sm font-bold text-slate-700 dark:text-slate-200" />
                    <button onClick={() => { setSearchOpen(false); setSearchText(''); }} className="ml-2 text-slate-300 hover:text-slate-500"><X size={14} /></button>
                </div>
            </div>
        ) : (
            <>
                <div className="flex items-center">
                    <button className="md:hidden mr-4 p-2 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-400" onClick={onBack}><ArrowLeft size={20}/></button>
                    <div className={`w-12 h-12 ${otherUser.color || 'bg-gray-400'} rounded-2xl flex items-center justify-center text-white font-bold shadow-md cursor-pointer`} onClick={() => onViewProfile(otherUser.id)}>
                        {otherUser.avatar}
                    </div>
                    <div className="ml-4 cursor-pointer" onClick={() => onViewProfile(otherUser.id)}>
                        <h2 className="text-lg font-bold leading-tight text-slate-900 dark:text-slate-100">{getDisplayName(otherUser.id)}</h2>
                        <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${otherUser.status === 'online' ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                            <p className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest">{otherUser.status === 'online' ? 'Online' : 'Offline'} • @{otherUser.username}</p>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2 relative">
                    <button onClick={() => setSearchOpen(true)} className="p-3 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl text-slate-400 transition-all"><Search size={20} /></button>
                    <button onClick={() => setMenuOpen(!menuOpen)} className={`p-3 rounded-2xl transition-all ${menuOpen ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400'}`}><MoreVertical size={20} /></button>
                    
                    {menuOpen && (
                        <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl dark:shadow-black/50 border border-slate-100 dark:border-slate-800 py-2 z-50 animate-in fade-in zoom-in-95 origin-top-right">
                           <button onClick={() => { onViewProfile(otherUser.id); setMenuOpen(false); }} className="w-full px-5 py-3 flex items-center gap-3 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left"><Info size={18} className="text-indigo-500" /> Open Profile</button>
                           <button onClick={() => { onOpenAlias(); setMenuOpen(false); }} className="w-full px-5 py-3 flex items-center gap-3 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left"><Edit2 size={18} className="text-indigo-500" /> Change Nickname</button>
                           <button onClick={() => { setSelectionMode(true); setMenuOpen(false); }} className="w-full px-5 py-3 flex items-center gap-3 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left"><CheckSquare size={18} className="text-indigo-500" /> Select Messages</button>
                           <div className="my-1 border-t border-slate-50 dark:border-slate-800" />
                           <button onClick={() => { onToggleBlock(); setMenuOpen(false); }} className={`w-full px-5 py-3 flex items-center gap-3 text-sm font-bold ${blockStatus.amIBlocker ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20' : 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20'} transition-colors text-left`}>{blockStatus.amIBlocker ? <ShieldCheck size={18} /> : <Ban size={18} />} {blockStatus.amIBlocker ? 'Unblock User' : 'Block User'}</button>
                           <button onClick={() => { onDeleteChat(); setMenuOpen(false); }} className="w-full px-5 py-3 flex items-center gap-3 text-sm font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors text-left"><Trash2 size={18} /> Delete Conversation</button>
                        </div>
                    )}
                </div>
            </>
        )}
      </header>

      {/* MESSAGES */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6 scroll-smooth custom-scrollbar">
        {/* CONNECTION REQUEST */}
        {isPending && !isRestricted && (
             <div className="p-8 bg-white dark:bg-slate-900 rounded-[2rem] border border-indigo-100 dark:border-slate-800 shadow-sm text-center">
                <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center mb-4 mx-auto">
                 {/* Replace recipientId with receiverId */}
{connection.receiverId === currentUser.id ? <UserPlus size={32} /> : <Clock size={32} />}
</div>
{connection.receiverId === currentUser.id ? (
                    <>
                        <h3 className="text-lg font-bold mb-2 text-slate-900 dark:text-white">Message Request</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">@{otherUser.username} wants to message you.</p>
                        <div className="flex gap-3 max-w-xs mx-auto">
                            <button onClick={() => handleRequest(otherUser.id, 'accept')} className="flex-1 bg-indigo-600 text-white font-black py-3 rounded-xl shadow-lg">Accept</button>
                            <button onClick={() => handleRequest(otherUser.id, 'reject')} className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 font-black py-3 rounded-xl">Decline</button>
                        </div>
                    </>
                ) : (
                    <p className="text-slate-500 dark:text-slate-400 text-sm italic">Waiting for @{otherUser.username} to accept your request.</p>
                )}
             </div>
        )}

        {filteredMessages.map((msg, index) => {
            const isMe = msg.senderId === currentUser.id;
            const isSelected = selectedIds.includes(msg.id);
            const isFirstUnread = msg.id === firstUnreadId;
            
            return (
                <React.Fragment key={msg.id}>
                    {isFirstUnread && (
                        <div 
                            ref={unreadRef} 
                            className="flex items-center justify-center py-6 animate-in fade-in slide-in-from-top-4"
                        >
                            <div className="flex items-center gap-3 px-6 py-2 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 rounded-full shadow-sm">
                                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                                    {initialUnreadCount} Unread Messages
                                </span>
                                <ChevronDown size={14} className="text-indigo-600 dark:text-indigo-400 animate-bounce" />
                            </div>
                        </div>
                    )}
                    
                    <div className={`flex flex-col w-full ${isMe ? 'items-end' : 'items-start'} group relative`}>
                        <div className={`flex items-center gap-3 w-full ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                            {selectionMode && (
                                <button onClick={() => toggleSelect(msg.id)} className={`flex-shrink-0 p-1.5 rounded-xl transition-all ${isSelected ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' : 'text-slate-300 dark:text-slate-600 hover:text-slate-400 dark:hover:text-slate-500'}`}>
                                    {isSelected ? <CheckSquare size={20} strokeWidth={3} /> : <Square size={20} strokeWidth={3} />}
                                </button>
                            )}
                            <div className="relative group/bubble max-w-[85%]">
                                <div 
                                    onContextMenu={(e) => handleContextMenu(e, msg.id, isMe)}
                                    onClick={() => selectionMode && toggleSelect(msg.id)}
                                    className={`px-6 py-3.5 shadow-sm text-[15px] font-medium leading-[1.6] cursor-pointer transition-all active:scale-[0.98] break-words whitespace-pre-wrap relative 
                                    ${isSelected ? 'ring-4 ring-indigo-100 dark:ring-indigo-900 scale-[1.01]' : ''} 
                                    ${msg.isDeletedForAll ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 italic border border-slate-200 dark:border-slate-700 rounded-[1.8rem]' : 
                                    isMe ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-[2rem] rounded-tr-lg shadow-md shadow-indigo-100 dark:shadow-none' : 
                                    'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-[2rem] rounded-tl-lg border border-slate-100 dark:border-slate-700 shadow-sm'}`}
                                >
                                    {msg.wasDuringBlock && !msg.isDeletedForAll && (
                                        <div className={`flex items-center gap-1.5 mb-1.5 text-[9px] font-black uppercase tracking-[0.1em] ${isMe ? 'text-indigo-200' : 'text-rose-500 dark:text-rose-400'}`}>
                                            <ShieldAlert size={10} strokeWidth={4} /> Sent during block
                                        </div>
                                    )}
                                    {msg.forwarded && !msg.isDeletedForAll && (
                                        <div className={`flex items-center gap-1.5 mb-1.5 text-[10px] font-black uppercase tracking-widest ${isMe ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500'}`}>
                                            <Forward size={12} strokeWidth={3} /> 
                                            <span className="truncate">
                                                Forwarded {msg.forwardedFromId ? `from ${msg.forwardedFromId === currentUser.id ? 'You' : getDisplayName(msg.forwardedFromId)}` : ''}
                                            </span>
                                        </div>
                                    )}
                                    {msg.type === MessageType.IMAGE ? (
                                        <img src={msg.content} alt="Content" className="rounded-lg max-h-72 object-cover" />
                                    ) : (
                                        <p>{msg.content}</p>
                                    )}
                                </div>
                                
                                {/* Hover Action Button */}
                                {!selectionMode && !isRestricted && (
                                    <button 
                                        onClick={(e) => handleContextMenu(e, msg.id, isMe)}
                                        className={`absolute top-1 ${isMe ? 'left-1 -translate-x-full' : 'right-1 translate-x-full'} p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 opacity-0 group-hover/bubble:opacity-100 transition-opacity hover:text-indigo-600`}
                                    >
                                        <ChevronDown size={14} />
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className={`flex items-center mt-1.5 px-2 gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-tighter uppercase tabular-nums">
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                           {/* Old: className={msg.status === 'read' ? "text-sky-400" : "text-slate-300 dark:text-slate-600"} */}
{/* New: */}
{isMe && !msg.isDeletedForAll && <CheckCheck size={14} className={msg.status === MessageStatus.READ ? "text-sky-400" : "text-slate-300 dark:text-slate-600"} strokeWidth={3} />}
                        </div>
                    </div>
                </React.Fragment>
            );
        })}
        
        {/* Context Menu */}
        {contextMenu && (
            <>
                <div className="fixed inset-0 z-40" onClick={() => setContextMenu(null)}></div>
                <div 
                    className="fixed z-50 bg-white dark:bg-slate-900 rounded-2xl shadow-xl dark:shadow-black/50 border border-slate-100 dark:border-slate-800 w-48 overflow-hidden animate-in fade-in zoom-in-95"
                    style={{ top: Math.min(contextMenu.y, window.innerHeight - 250), left: Math.min(contextMenu.x, window.innerWidth - 200) }}
                >
                    {contextMenu.canCopy ? (
                        <>
                            <button onClick={() => { handleCopy(filteredMessages.find(m => m.id === contextMenu.messageId)?.content || ''); }} className="w-full text-left px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2">
                                <Copy size={16} /> Copy
                            </button>
                            <button onClick={() => { onForward([contextMenu.messageId]); setContextMenu(null); }} className="w-full text-left px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2">
                                <Forward size={16} /> Forward
                            </button>
                        </>
                    ) : (
                        <div className="px-4 py-3 text-xs font-black uppercase text-rose-500 dark:text-rose-400 flex items-center gap-2 italic">
                            <Lock size={14} /> Restricted
                        </div>
                    )}
                    <button onClick={() => startSelect(contextMenu.messageId)} className="w-full text-left px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2">
                        <CheckSquare size={16} /> Select
                    </button>
                    <div className="border-t border-slate-100 dark:border-slate-800 my-1"></div>
                    <button onClick={() => handleSingleDelete(contextMenu.messageId, false)} className="w-full text-left px-4 py-3 text-sm font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 flex items-center gap-2">
                        <Trash2 size={16} /> Delete for me
                    </button>
                    {contextMenu.isSender && (
                        <button onClick={() => handleSingleDelete(contextMenu.messageId, true)} className="w-full text-left px-4 py-3 text-sm font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 flex items-center gap-2">
                            <Trash2 size={16} /> Delete for everyone
                        </button>
                    )}
                </div>
            </>
        )}

        {/* BLOCK BANNER */}
        {isRestricted && (
             <div className={`p-8 rounded-[2rem] border shadow-sm text-center animate-in fade-in zoom-in-95 ${blockStatus.amIBlocker ? 'bg-white dark:bg-slate-900 border-rose-100 dark:border-rose-900/30 shadow-rose-50 dark:shadow-none' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                 <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 mx-auto ${blockStatus.amIBlocker ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-500 dark:text-rose-400' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'}`}>
                     <Ban size={32} />
                 </div>
                 <h3 className="text-lg font-bold mb-2 tracking-tight text-slate-900 dark:text-white">{blockStatus.amIBlocker ? 'You blocked this user' : 'Conversation Restricted'}</h3>
                 <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 max-w-xs mx-auto leading-relaxed">
                     {blockStatus.amIBlocker ? "You cannot send messages while this user is blocked. Unblock them to resume your conversation." : "You are unable to send messages to this contact at this time."}
                 </p>
                 {blockStatus.amIBlocker && (
                     <button onClick={onToggleBlock} className="bg-rose-500 text-white font-black px-6 py-3 rounded-xl shadow-lg shadow-rose-100 dark:shadow-none transition-all hover:scale-105 active:scale-95">
                         Unblock @{otherUser.username}
                     </button>
                 )}
             </div>
        )}
        <div ref={endRef} />
      </div>

      {/* FOOTER */}
      <footer className="p-6 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 sticky bottom-0 z-30 transition-colors duration-200">
          <div className={`max-w-4xl mx-auto flex items-center gap-4 bg-slate-50 dark:bg-slate-800 p-2 rounded-3xl border border-slate-100 dark:border-slate-700 transition-all ${isRestricted || selectionMode || isPending ? 'opacity-40 grayscale cursor-not-allowed pointer-events-none' : 'focus-within:border-indigo-200 dark:focus-within:border-indigo-800'}`}>
              <button className="p-3 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"><Paperclip size={22} /></button>
              <input 
                  type="text" 
                  value={text} 
                  onChange={e => setText(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder={selectionMode ? "Selection Mode" : isRestricted ? "Conversation Restricted" : isPending ? "Waiting for request acceptance..." : connection?.status === 'accepted' ? "Write something..." : "Waiting for connection..."} 
                  className="flex-1 bg-transparent border-none outline-none text-sm font-medium text-slate-700 dark:text-slate-200 py-3 placeholder-slate-400 dark:placeholder-slate-500"
                  disabled={isRestricted || selectionMode || isPending}
              />
              <button onClick={handleSend} disabled={!text.trim()} className="p-3.5 rounded-2xl bg-indigo-600 text-white shadow-lg active:scale-95 disabled:bg-slate-200 dark:disabled:bg-slate-700 disabled:text-slate-400 transition-all self-end"><Send size={18} /></button>
          </div>
      </footer>
    </div>
  );
};