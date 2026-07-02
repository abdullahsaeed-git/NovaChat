import React, { useState } from 'react';
import { useStore } from '../services/store';
import { Search, Pin, Plus, LogOut, Image as ImageIcon, Ban, Moon, Sun } from 'lucide-react';

interface ChatListProps {
  onSelectChat: (chatId: string) => void;
  selectedChatId: string | null;
  onOpenSettings: () => void;
  onOpenAI: () => void;
  onOpenNewChat: () => void;
}

export const ChatList: React.FC<ChatListProps> = ({ onSelectChat, selectedChatId, onOpenSettings, onOpenAI, onOpenNewChat }) => {
  const { chats, currentUser, users, getDisplayName, getBlockStatus, logout, theme, toggleTheme, getUnreadCount } = useStore();
  const [searchTerm, setSearchTerm] = useState('');

  if (!currentUser) return null;

  // Filter out chats hidden by current user and limit to participants
  const visibleChats = chats.filter(c => 
      c.participants.includes(currentUser.id) && 
      !c.hiddenBy.includes(currentUser.id)
  );

  const filteredChats = visibleChats
    .filter(c => {
        const otherId = c.participants.find(p => p !== currentUser.id);
        const name = otherId ? getDisplayName(otherId) : "Unknown";
        return name.toLowerCase().includes(searchTerm.toLowerCase());
    })
    .sort((a, b) => {
        // Sort by Pinned for current user
        const aPinned = a.pinnedBy.includes(currentUser.id);
        const bPinned = b.pinnedBy.includes(currentUser.id);
        if (aPinned && !bPinned) return -1;
        if (!aPinned && bPinned) return 1;

        // Sort by timestamp
        const aTime = a.messages.length > 0 ? a.messages[a.messages.length - 1].timestamp : 0;
        const bTime = b.messages.length > 0 ? b.messages[b.messages.length - 1].timestamp : 0;
        return bTime - aTime;
    });

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-20 transition-colors duration-200">
      <div className="p-6">
          {/* User Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800 p-1.5 pr-4 rounded-2xl group cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors" onClick={onOpenSettings}>
              <div className={`w-10 h-10 ${currentUser?.color || 'bg-indigo-600'} rounded-xl flex items-center justify-center text-white font-bold shadow-md`}>
                  {currentUser?.avatar}
              </div>
              <div className="hidden sm:block">
                  <h2 className="text-sm font-bold leading-none text-slate-800 dark:text-slate-100">{currentUser?.displayName}</h2>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold mt-0.5 block">@{currentUser?.username}</span>
              </div>
            </div>
            <div className="flex gap-1">
                <button onClick={toggleTheme} className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-2xl transition-all" title={theme === 'dark' ? "Light Mode" : "Dark Mode"}>
                    {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <button onClick={onOpenAI} className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-2xl transition-all" title="AI Tools"><ImageIcon size={18} /></button>
                <button onClick={logout} className="p-3 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-900/20 text-slate-400 hover:text-rose-500 rounded-2xl transition-all" title="Logout"><LogOut size={18} /></button>
            </div>
          </div>

          {/* Title & Add */}
          <div className="flex items-center justify-between mb-4">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">Inbox</h1>
              <button onClick={onOpenNewChat} className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl hover:bg-indigo-600 dark:hover:bg-indigo-500 hover:text-white dark:hover:text-white transition-all shadow-sm">
                  <Plus size={20} />
              </button>
          </div>

          {/* Search */}
          <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
                placeholder="Search..." 
                className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 pl-10 pr-4 text-sm font-medium text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900 transition-all placeholder-slate-400" 
              />
          </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 custom-scrollbar">
        {filteredChats.map(chat => {
            const otherId = chat.participants.find(p => p !== currentUser?.id) || chat.id;
            const otherUser = users.find(u => u.id === otherId);
            // Filter messages for preview that aren't deleted for me
            const validMessages = chat.messages.filter(m => !m.deletedBy.includes(currentUser.id));
            const lastMsg = validMessages.length > 0 ? validMessages[validMessages.length - 1] : null;
            const isActive = selectedChatId === chat.id;
            const bStatus = getBlockStatus(otherId);
            const unreadCount = getUnreadCount(chat);
            const isPinned = chat.pinnedBy.includes(currentUser.id);
            
            return (
              <div 
                key={chat.id} 
                onClick={() => onSelectChat(chat.id)} 
                className={`flex items-center p-4 mb-2 rounded-3xl cursor-pointer transition-all border border-transparent ${isActive ? 'bg-indigo-600 text-white shadow-xl scale-[1.02]' : 'hover:bg-slate-50 dark:hover:bg-slate-800 dark:border-transparent'}`}
              >
                <div className="relative">
                    <div className={`w-14 h-14 ${isActive ? 'bg-white/20' : otherUser?.color || 'bg-slate-400'} rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-inner`}>
                        {otherUser?.avatar}
                    </div>
                    {unreadCount > 0 && !isActive && (
                        <div className="absolute -top-1 -right-1 bg-indigo-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full border-2 border-white dark:border-slate-900">
                            {unreadCount}
                        </div>
                    )}
                    {bStatus.amIBlocker && !isActive && (
                        <div className="absolute -top-1 -right-1 bg-rose-500 text-white p-1 rounded-full border-2 border-white dark:border-slate-900 animate-in zoom-in">
                            <Ban size={10} strokeWidth={4} />
                        </div>
                    )}
                    {isPinned && !isActive && (
                        <div className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-700 p-1 rounded-full border border-slate-100 dark:border-slate-600 shadow-sm">
                            <Pin size={10} className="text-slate-400 dark:text-slate-200" fill="currentColor"/>
                        </div>
                    )}
                </div>
                <div className="ml-4 flex-1 overflow-hidden">
                  <div className="flex justify-between items-baseline mb-0.5">
                      <h3 className={`font-bold text-sm truncate ${isActive ? 'text-white' : 'text-slate-800 dark:text-slate-100'}`}>{otherUser ? getDisplayName(otherId) : 'Unknown'}</h3>
                      {lastMsg && <span className={`text-[10px] font-bold uppercase ${isActive ? 'opacity-80' : 'text-slate-500 dark:text-slate-400'}`}>
                          {new Date(lastMsg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>}
                  </div>
                  <p className={`text-xs truncate font-medium ${isActive ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'}`}>
                      {bStatus.amIBlocker ? 'User blocked' : lastMsg ? (
                          (lastMsg.senderId === currentUser?.id ? 'You: ' : '') + 
                          (lastMsg.type === 'image' ? '📷 Image' : lastMsg.content)
                      ) : 'New conversation'}
                  </p>
                </div>
              </div>
            );
        })}
      </div>
    </div>
  );
};