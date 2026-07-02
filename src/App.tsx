// import { supabase } from "./lib/supabase";
import React, { useState, useEffect } from 'react';
import { StoreProvider, useStore } from './services/store';
import { Auth } from './components/Auth';
import { ChatList } from './components/ChatList';
import { ChatWindow } from './components/ChatWindow';
// import { AITools } from './components/AITools';
import { X, Trash2, Eraser, MessageCircleOff, Ban, Eye, EyeOff, History, RefreshCw, Forward, Search, FileText, User, Clock as ClockIcon, ShieldCheck, AtSign, UserCircle } from 'lucide-react';
import { MessageType } from './types';

const Modals = ({
    activeChatId,
    modals,
    closeModal,
    onCatchUp,
    onBlock,
    onDeleteChat,
    onSetAlias,
    onForward
}: any) => {
    const { users, aliases, chats, currentUser, getDisplayName } = useStore();

    let targetUserId = modals.userId;
    if (!targetUserId && activeChatId && currentUser) {
        const chat = chats.find(c => c.id === activeChatId);
        if (chat) {
            targetUserId = chat.participants.find(p => p !== currentUser.id);
        } else {
            targetUserId = activeChatId; 
        }
    }

    const activeUser = users.find(u => u.id === targetUserId);
    const currentAlias = (currentUser && targetUserId && aliases[currentUser.id]?.[targetUserId]) || '';
    const [aliasInput, setAliasInput] = useState(currentAlias);
    const [forwardSearch, setForwardSearch] = useState('');

    const handleCopySelection = (format: 'text' | 'names' | 'all') => {
        if (!modals.msgIds || !currentUser) return;
        
        // Flatten all messages and filter by both selection and privacy
        const selectedMsgs = chats
            .flatMap(c => c.messages)
            .filter(m => modals.msgIds.includes(m.id) && !m.isDeletedForAll && m.type === MessageType.TEXT)
            .filter(m => {
                const sender = users.find(u => u.id === m.senderId);
                // Allow copying if it's my own message or if sender hasn't disabled it
                return m.senderId === currentUser.id || !sender?.preventForwardCopy;
            })
            .sort((a, b) => a.timestamp - b.timestamp);

        if (selectedMsgs.length === 0) {
            alert("No messages could be copied due to privacy settings.");
            closeModal();
            return;
        }

        const transcript = selectedMsgs.map(m => {
            const time = new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const senderName = getDisplayName(m.senderId);
            
            if (format === 'text') return m.content;
            if (format === 'names') return `${senderName}: ${m.content}`;
            return `[${time}] ${senderName}: ${m.content}`;
        }).join('\n');

        navigator.clipboard.writeText(transcript);
        closeModal();
    };

    return (
        <div className="absolute inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl dark:shadow-black/50 p-8 border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
                {modals.type === 'catchup' && (
                    <div className="text-center">
                        <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-3xl flex items-center justify-center mx-auto mb-6"><History size={32} /></div>
                        <h2 className="text-2xl font-black mb-2 text-slate-900 dark:text-white">Catch-up</h2>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">@{activeUser?.username} sent messages while blocked. View them?</p>
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => { onCatchUp(targetUserId, true); closeModal(); }} className="bg-indigo-600 text-white font-black py-4 rounded-2xl shadow-xl">Yes</button>
                            <button onClick={() => { onCatchUp(targetUserId, false); closeModal(); }} className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-black py-4 rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700">No</button>
                        </div>
                    </div>
                )}
                {modals.type === 'block' && (
                    <div className="text-center">
                        <div className="w-16 h-16 bg-rose-50 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400 rounded-3xl flex items-center justify-center mx-auto mb-6"><Ban size={32} /></div>
                        <h2 className="text-2xl font-black mb-2 text-slate-900 dark:text-white">Block Strategy</h2>
                        <div className="space-y-3 text-left">
                             <button onClick={() => { onBlock(targetUserId, true); closeModal(); }} className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-900/20 border-transparent rounded-2xl transition-all group"><div><p className="font-black text-slate-800 dark:text-white text-sm">Overt Block</p><p className="text-[11px] text-slate-400 dark:text-slate-500 font-bold uppercase mt-1">Show them they are blocked</p></div><Eye size={20} className="text-slate-400 dark:text-slate-500" /></button>
                             <button onClick={() => { onBlock(targetUserId, false); closeModal(); }} className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 border-transparent rounded-2xl transition-all group"><div><p className="font-black text-slate-800 dark:text-white text-sm">Silent Block</p><p className="text-[11px] text-slate-400 dark:text-slate-500 font-bold uppercase mt-1">Ghost mode</p></div><EyeOff size={20} className="text-slate-400 dark:text-slate-500" /></button>
                             <button onClick={closeModal} className="w-full py-4 text-center text-slate-400 dark:text-slate-500 font-bold text-sm hover:text-slate-600 dark:hover:text-slate-300">Cancel</button>
                        </div>
                    </div>
                )}
                {modals.type === 'delete' && (
                     <div className="text-center">
                        <div className="w-16 h-16 bg-rose-50 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400 rounded-3xl flex items-center justify-center mx-auto mb-6"><Trash2 size={32} /></div>
                        <h2 className="text-2xl font-black mb-2 text-slate-900 dark:text-white">Delete Conversation</h2>
                        <div className="space-y-3">
                            <button onClick={() => { onDeleteChat('hide'); closeModal(); }} className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 border-transparent rounded-2xl transition-all group"><div className="text-left"><p className="font-black text-sm text-slate-800 dark:text-white">Remove Chat</p></div><MessageCircleOff size={20} className="text-slate-400 dark:text-slate-500" /></button>
                            <button onClick={() => { onDeleteChat('clear'); closeModal(); }} className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 border-transparent rounded-2xl transition-all group"><div className="text-left"><p className="font-black text-sm text-slate-800 dark:text-white">Clear History</p></div><Eraser size={20} className="text-slate-400 dark:text-slate-500" /></button>
                            <button onClick={() => { onDeleteChat('delete'); closeModal(); }} className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-900/20 border-transparent rounded-2xl transition-all group"><div className="text-left"><p className="font-black text-sm text-slate-800 dark:text-white">Delete Entirely</p></div><Trash2 size={20} className="text-rose-400" /></button>
                            <button onClick={closeModal} className="w-full py-4 text-center text-slate-400 dark:text-slate-500 font-bold text-sm hover:text-slate-600 dark:hover:text-slate-300">Cancel</button>
                        </div>
                    </div>
                )}
                {modals.type === 'copy_options' && (
                    <div className="text-center">
                        <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-3xl flex items-center justify-center mx-auto mb-6"><FileText size={32} /></div>
                        <h2 className="text-2xl font-black mb-2 text-slate-900 dark:text-white">Copy Selection</h2>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">How would you like to format your copied messages?</p>
                        <div className="space-y-3">
                            <button onClick={() => handleCopySelection('text')} className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-2xl transition-all group">
                                <div className="text-left"><p className="font-black text-sm text-slate-800 dark:text-white">Just the text</p></div>
                                <FileText size={20} className="text-slate-400" />
                            </button>
                            <button onClick={() => handleCopySelection('names')} className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-2xl transition-all group">
                                <div className="text-left"><p className="font-black text-sm text-slate-800 dark:text-white">Include Senders</p></div>
                                <User size={20} className="text-slate-400" />
                            </button>
                            <button onClick={() => handleCopySelection('all')} className="w-full flex items-center justify-between p-5 bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-2xl transition-all group">
                                <div className="text-left"><p className="font-black text-sm text-slate-800 dark:text-white">All info (Names & Time)</p></div>
                                <ClockIcon size={20} className="text-slate-400" />
                            </button>
                            <button onClick={closeModal} className="w-full py-4 text-center text-slate-400 dark:text-slate-500 font-bold text-sm hover:text-slate-600 dark:hover:text-slate-300">Cancel</button>
                        </div>
                    </div>
                )}
                {modals.type === 'alias' && activeUser && (
                     <>
                        <h2 className="text-2xl font-black mb-6 text-slate-900 dark:text-white">Set Nickname</h2>
                        <div className="flex items-center gap-3 mb-4 p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                             <div className={`w-10 h-10 ${activeUser.color || 'bg-gray-400'} rounded-xl flex items-center justify-center text-white font-bold text-sm`}>{activeUser.avatar}</div>
                             <div>
                                 <p className="font-bold text-slate-900 dark:text-white text-sm">{getDisplayName(activeUser.id)}</p>
                                 <p className="text-[10px] font-bold text-slate-400">@{activeUser.username}</p>
                             </div>
                        </div>
                        <input autoFocus type="text" value={aliasInput} onChange={(e) => setAliasInput(e.target.value)} placeholder="Nickname..." className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl p-4 font-bold outline-none shadow-sm mb-4 text-slate-900 dark:text-white placeholder-slate-400" />
                        <div className="flex gap-3">
                            <button onClick={() => { onSetAlias(targetUserId, aliasInput); closeModal(); }} className="flex-1 bg-indigo-600 text-white font-black py-4 rounded-2xl shadow-lg">Save</button>
                            {currentUser && aliases[currentUser.id]?.[targetUserId] && <button onClick={() => { onSetAlias(targetUserId, undefined); closeModal(); }} className="p-4 bg-slate-100 dark:bg-slate-800 rounded-2xl hover:text-indigo-600 dark:hover:text-indigo-400 text-slate-500"><RefreshCw size={20} /></button>}
                        </div>
                     </>
                )}
                {modals.type === 'profile' && activeUser && (
                    <div className="text-center">
                        <div className="flex justify-between items-start mb-6"><button onClick={closeModal} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full text-slate-500"><X size={20}/></button><h2 className="text-xl font-black mt-2 text-slate-900 dark:text-white">Profile</h2><div className="w-9" /></div>
                        <div className={`w-24 h-24 ${activeUser.color || 'bg-gray-400'} rounded-[2rem] flex items-center justify-center text-white font-bold text-3xl mx-auto shadow-xl mb-4`}>{activeUser.avatar}</div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white">{getDisplayName(activeUser.id)}</h3>
                        <p className="text-indigo-600 dark:text-indigo-400 font-bold mb-4">@{activeUser.username}</p>
                        <div className="bg-slate-50 dark:bg-slate-800 p-6 rounded-3xl text-left mb-6">
                            <p className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 mb-2">About</p>
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed mb-4">{activeUser.bio}</p>
                            <p className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 mb-2">Privacy</p>
                            <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${activeUser.privacy === 'public' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                                <span className="text-sm font-bold text-slate-700 dark:text-slate-200 capitalize">{activeUser.privacy} Account</span>
                            </div>
                        </div>
                        <button onClick={closeModal} className="w-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-black py-4 rounded-2xl transition-all hover:bg-slate-200 dark:hover:bg-slate-700">Close</button>
                    </div>
                )}
                {modals.type === 'forward' && (
                    <>
                       <div className="flex items-center justify-between mb-6"><h2 className="text-2xl font-black text-slate-900 dark:text-white">Forward</h2><button onClick={closeModal} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full text-slate-500"><X size={20}/></button></div>
                       <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl p-3 flex items-center mb-4">
                           <Search className="text-slate-400 mr-2" size={20} />
                           <input 
                               type="text" 
                               value={forwardSearch} 
                               onChange={(e) => setForwardSearch(e.target.value)} 
                               placeholder="Search chats..." 
                               className="bg-transparent font-bold text-slate-900 dark:text-white outline-none w-full placeholder-slate-400"
                           />
                       </div>
                       <div className="max-h-80 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                           {users
                               .filter(u => {
                                   const isInChatList = chats.some(c => c.participants.includes(currentUser?.id || '') && c.participants.includes(u.id));
                                   const matchesSearch = u.displayName.toLowerCase().includes(forwardSearch.toLowerCase()) || u.username.toLowerCase().includes(forwardSearch.toLowerCase());
                                   return u.id !== currentUser?.id && isInChatList && matchesSearch;
                               })
                               .map(contact => (
                               <button key={contact.id} onClick={() => { onForward(modals.msgIds, contact.id); closeModal(); }} className="w-full flex items-center p-3 rounded-2xl border border-slate-50 dark:border-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all group">
                                   <div className={`w-10 h-10 ${contact.color || 'bg-gray-400'} rounded-xl flex items-center justify-center text-white font-bold text-sm mr-4`}>{contact.avatar}</div>
                                   <div className="flex-1 text-left"><p className="font-bold text-slate-800 dark:text-white leading-none">{getDisplayName(contact.id)}</p>
                                   <p className="text-[10px] font-bold text-slate-400 mt-0.5">@{contact.username}</p></div>
                                   <Forward size={18} className="text-slate-400 dark:text-slate-500 group-hover:text-indigo-500" />
                               </button>
                           ))}
                           {users.filter(u => chats.some(c => c.participants.includes(currentUser?.id || '') && c.participants.includes(u.id))).length === 0 && (
                               <p className="text-center text-slate-400 text-sm font-bold py-4">No recent chats to forward to.</p>
                           )}
                       </div>
                    </>
                )}
                {modals.type === 'new_chat' && (
                    <NewChatModal onClose={closeModal} />
                )}
                {modals.type === 'settings' && (
                    <SettingsModal onClose={closeModal} />
                )}
            </div>
        </div>
    );
};

const NewChatModal = ({ onClose }: { onClose: () => void }) => {
    const { createChat } = useStore();
    const [q, setQ] = useState('');
    const [error, setError] = useState('');
    return (
        <>
            <div className="flex justify-between items-center mb-6"><h2 className="text-2xl font-black text-slate-900 dark:text-white">New Chat</h2><button onClick={onClose} className="text-slate-500"><X /></button></div>
            <input autoFocus type="text" value={q} onChange={(e) => { setQ(e.target.value); setError(''); }} placeholder="Username..." className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl p-4 font-bold outline-none mb-4 text-slate-900 dark:text-white placeholder-slate-400" />
            {error && <p className="text-xs text-rose-500 font-bold px-1 mb-4">{error}</p>}
            <button onClick={async () => { try { await createChat(q); onClose(); } catch(e: any) { setError(e.message); } }} className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700">Connect</button>
        </>
    );
};

const SettingsModal = ({ onClose }: { onClose: () => void }) => {
    const { currentUser, updateProfile } = useStore();
    const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
    const [username, setUsername] = useState(currentUser?.username || '');
    const [bio, setBio] = useState(currentUser?.bio || '');
    const [privacy, setPrivacy] = useState(currentUser?.privacy || 'public');
    const [preventForwardCopy, setPreventForwardCopy] = useState(currentUser?.preventForwardCopy || false);

    const handleSave = async () => {
        if (!displayName.trim() || !username.trim()) return;
        
        try {
            await updateProfile({ 
                displayName, 
                username: username.toLowerCase(), 
                bio, 
                privacy, 
                preventForwardCopy 
            });
            onClose();
        } catch (e: any) {
            alert(e.message);
        }
    };

    return (
        <>
            <div className="flex justify-between items-center mb-6"><h2 className="text-2xl font-black text-slate-900 dark:text-white">Profile Settings</h2><button onClick={onClose} className="text-slate-500"><X /></button></div>
             <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1.5 tracking-wider">Display Name</label>
                        <div className="relative">
                            <UserCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl py-3.5 pl-11 pr-4 font-bold outline-none text-slate-900 dark:text-white border border-transparent focus:border-indigo-100 dark:focus:border-indigo-900 transition-all" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1.5 tracking-wider">Username</label>
                        <div className="relative">
                            <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl py-3.5 pl-11 pr-4 font-bold outline-none text-slate-900 dark:text-white border border-transparent focus:border-indigo-100 dark:focus:border-indigo-900 transition-all" />
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1.5 tracking-wider">Bio</label>
                    <textarea className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl p-4 font-medium outline-none text-slate-900 dark:text-white border border-transparent focus:border-indigo-100 dark:focus:border-indigo-900 transition-all" rows={2} value={bio} onChange={e => setBio(e.target.value)} />
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                    <div>
                         <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-1.5 tracking-wider">Privacy Mode</label>
                         <select className="w-full bg-slate-50 dark:bg-slate-800 rounded-2xl py-3.5 px-4 font-bold outline-none text-slate-900 dark:text-white border border-transparent focus:border-indigo-100 dark:focus:border-indigo-900 transition-all appearance-none cursor-pointer" value={privacy} onChange={e => setPrivacy(e.target.value as any)}>
                             <option value="public">Public (Everyone can see me)</option>
                             <option value="private">Private (Request required)</option>
                         </select>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-3xl border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                                <ShieldCheck className="text-indigo-600 dark:text-indigo-400" size={20} />
                                <span className="font-black text-slate-800 dark:text-white text-sm">Content Protection</span>
                            </div>
                            <button 
                                onClick={() => setPreventForwardCopy(!preventForwardCopy)}
                                className={`w-12 h-6 rounded-full transition-all relative ${preventForwardCopy ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                            >
                                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${preventForwardCopy ? 'left-7' : 'left-1'}`} />
                            </button>
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 leading-relaxed uppercase">
                            Disallow others from copying text or forwarding your messages.
                        </p>
                    </div>
                </div>

                <button onClick={handleSave} className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-100 dark:shadow-none transition-all active:scale-[0.98]">Save Changes</button>
             </div>
        </>
    );
};

const MainLayout: React.FC = () => {
  const { currentUser, chats, blockUser, unblockUser, handleCatchUp, getBlockStatus, deleteChat, setAlias, forwardMessages } = useStore();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<{ type: string; msgIds?: string[]; userId?: string } | null>(null);
//   const [showAI, setShowAI] = useState(false);

  const activeChat = chats.find(c => c.id === selectedChatId);
  const targetUserId = activeChat ? activeChat.participants.find(p => p !== currentUser?.id) : null;

  useEffect(() => {
    setSelectedChatId(null);
  }, [currentUser]);

  if (!currentUser) return <Auth />;

  const handleToggleBlock = () => {
      if (!targetUserId) return;
      const status = getBlockStatus(targetUserId); 
      if (status.amIBlocker) {
          unblockUser(targetUserId);
      } else {
          setActiveModal({ type: 'block', userId: targetUserId });
      }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <div className={`${selectedChatId ? 'hidden md:flex' : 'flex'} w-full md:w-[380px] flex-col h-full bg-white dark:bg-slate-900 z-20 transition-colors duration-200`}>
        <ChatList 
            onSelectChat={setSelectedChatId} 
            selectedChatId={selectedChatId} 
            onOpenSettings={() => setActiveModal({ type: 'settings' })}
            onOpenAI={() => console.log("Ai Feature comming soon")}
            onOpenNewChat={() => setActiveModal({ type: 'new_chat' })}
        />
      </div>

      <div className={`${!selectedChatId ? 'hidden md:flex' : 'flex'} flex-1 h-full bg-slate-50 dark:bg-slate-950 flex-col relative transition-colors duration-200`}>
        {selectedChatId ? (
          <ChatWindow 
            chatId={selectedChatId} 
            onBack={() => setSelectedChatId(null)} 
            onViewProfile={(id) => setActiveModal({ type: 'profile', userId: id })}
            onOpenAlias={() => setActiveModal({ type: 'alias', userId: targetUserId || undefined })}
            onDeleteChat={() => setActiveModal({ type: 'delete' })}
            onToggleBlock={handleToggleBlock}
            onForward={(ids) => setActiveModal({ type: 'forward', msgIds: ids })}
            onOpenCopyOptions={(ids) => setActiveModal({ type: 'copy_options', msgIds: ids })}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-300 dark:text-slate-600 italic text-center">Select a conversation from the sidebar</div>
        )}
      </div>

      {activeModal && (
          <Modals 
            activeChatId={selectedChatId} 
            modals={activeModal} 
            closeModal={() => setActiveModal(null)} 
            onCatchUp={(uid: string, entertain: boolean) => handleCatchUp(uid, entertain)}
            onBlock={(uid: string, showOther: boolean) => blockUser(uid, showOther)}
            onDeleteChat={(mode: any) => { if (selectedChatId) { deleteChat(selectedChatId, mode); if (mode !== 'clear') setSelectedChatId(null); } }}
            onSetAlias={(uid: string, alias: string | undefined) => setAlias(uid, alias)}
            onForward={forwardMessages}
          />
      )}
      {/* {showAI && <AITools onClose={() => setShowAI(false)} />} */}
    </div>
  );
};

const App: React.FC = () => {


// const test = async () => {
//   const { data, error } = await supabase
//     .from("profiles")
//     .select("*");

//   console.log(data, error);
// };

// test();
  return (
    // <>
    // <div>
    //   hi
    // </div>
    // </>
    <StoreProvider>
      <MainLayout />
    </StoreProvider>


  );
};

export default App;