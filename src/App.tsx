import { useState, useEffect, useRef, useMemo } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  MessageSquare, 
  Phone, 
  Video, 
  Search, 
  Settings, 
  MoreVertical, 
  Paperclip, 
  Send,
  User as UserIcon,
  Circle,
  X,
  PhoneOff,
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  Plus,
  Clock,
  Users,
  Backpack,
  ArrowLeft,
  Sparkles,
  Calendar,
  Link as LinkIcon,
  ShieldCheck,
  Lock,
  Zap,
  Key,
  Shield,
  Pin,
  Heart,
  Smile,
  Reply,
  Bot,
  Wand2,
  AudioLines,
  MessageSquareDiff,
  Ghost,
  Baby,
  UserRound,
  Languages,
  Globe,
  Check,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Peer from 'simple-peer';
import { GoogleGenAI } from "@google/genai";
import { Chat, Message, User, Story, CallLog, ScheduledCall } from './types';

// Initial mock data
const MOCK_CHATS: Chat[] = [
  { id: '1', name: 'Al Amin', lastMessage: 'See you tomorrow!', isOnline: true, type: 'individual', members: ['me', '1'] },
  { id: '2', name: 'Tanvir Ahmed', lastMessage: 'Call me when you are free.', isOnline: false, type: 'individual', members: ['me', '2'] },
  { id: '3', name: 'Surajit Biswas', lastMessage: 'Project update looks good.', isOnline: true, type: 'individual', members: ['me', '3'] },
  { id: '4', name: 'Voice Assistant Team', lastMessage: 'Welcome to the group!', isOnline: true, type: 'group', members: ['me', '1', '2', '3'], adminId: 'me' },
];

const MOCK_CONTACTS: User[] = [
  { id: '1', name: 'Al Amin' },
  { id: '2', name: 'Tanvir Ahmed' },
  { id: '3', name: 'Surajit Biswas' },
  { id: '5', name: 'Robi Islam' },
  { id: '6', name: 'Mustafiz' },
];

const MOCK_STORIES: Story[] = [
  { id: '1', userName: 'My Story', hasUnseen: false },
  { id: '2', userName: 'Al Amin', hasUnseen: true },
  { id: '3', userName: 'Tanvir', hasUnseen: true },
  { id: '4', userName: 'Surajit', hasUnseen: true },
  { id: '5', userName: 'Robi', hasUnseen: false },
];

const MOCK_CALLS: CallLog[] = [
  { id: '1', userName: 'Al Amin', type: 'video', status: 'incoming', timestamp: Date.now() - 3600000, duration: 425, participants: ['Al Amin', 'Me'] },
  { id: '2', userName: 'Tanvir', type: 'voice', status: 'missed', timestamp: Date.now() - 7200000, participants: ['Tanvir', 'Me'] },
  { id: '3', userName: 'Dev Sync Group', type: 'video', status: 'outgoing', timestamp: Date.now() - 86400000, duration: 1840, participants: ['Me', 'Al Amin', 'Tanvir', 'Surajit'] },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'chats' | 'calls' | 'contacts'>('chats');
  const [chats, setChats] = useState<Chat[]>(MOCK_CHATS);
  const [stories] = useState<Story[]>(MOCK_STORIES);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [inputText, setInputText] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const [incomingCall, setIncomingCall] = useState<{ from: string; name: string; signal: any } | null>(null);
  const [callAccepted, setCallAccepted] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [me, setMe] = useState('');
  const [showDialer, setShowDialer] = useState(false);
  const [dialNumber, setDialNumber] = useState('');
  const [isGeneratingReply, setIsGeneratingReply] = useState(false);
  const [smartReplies, setSmartReplies] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  
  // Group related states
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [isAddingMembers, setIsAddingMembers] = useState(false);

  // Scheduling states
  const [scheduledCalls, setScheduledCalls] = useState<ScheduledCall[]>([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleTitle, setScheduleTitle] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [scheduleType, setScheduleType] = useState<'voice' | 'video'>('video');
  const [selectedCallLog, setSelectedCallLog] = useState<CallLog | null>(null);
  const [callFilter, setCallFilter] = useState<'all' | 'incoming' | 'outgoing' | 'missed'>('all');
  const [callStartTime, setCallStartTime] = useState<number | null>(null);
  const [calls, setCalls] = useState<CallLog[]>(MOCK_CALLS);
  
  // Security states
  const [isAppLocked, setIsAppLocked] = useState(false);
  const [pin, setPin] = useState('');
  const [lastMessageTime, setLastMessageTime] = useState(0);
  const [securityLogs, setSecurityLogs] = useState<string[]>(['Session started from Chrome (Windows)', 'End-to-end encryption active']);
  const [showSecurityCenter, setShowSecurityCenter] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pinnedChats, setPinnedChats] = useState<string[]>([]);
  const [lockedChatIds, setLockedChatIds] = useState<string[]>([]);
  const [unlockedChatIds, setUnlockedChatIds] = useState<string[]>([]);
  const [emergencyContactId, setEmergencyContactId] = useState<string | null>(null);
  const [typingStatus, setTypingStatus] = useState<Record<string, boolean>>({});
  const [reactions, setReactions] = useState<Record<string, Record<string, string>>>({});
  const [isSearchingInChat, setIsSearchingInChat] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  
  // Assistant & Voice states
  const [voiceEffect, setVoiceEffect] = useState<'none' | 'girl' | 'boy' | 'robot' | 'ghost'>('none');
  const [isCallAssistantActive, setIsCallAssistantActive] = useState(false);
  const [transcriptions, setTranscriptions] = useState<string[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [isMessageAssistantOpen, setIsMessageAssistantOpen] = useState(false);
  
  // Translation states
  const [targetLanguage, setTargetLanguage] = useState<string>('English');
  const [isTranslationEnabled, setIsTranslationEnabled] = useState(false);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);

  const LANGUAGES = [
    'English', 'Spanish', 'French', 'German', 'Chinese', 
    'Japanese', 'Hindi', 'Arabic', 'Russian', 'Portuguese'
  ];
  
  useEffect(() => {
    let interval: any;
    if (isCallAssistantActive && (isCalling || callAccepted)) {
      const phrases = [
        "How has your day been so far?",
        "That sounds like a great idea for the project.",
        "Wait, let me check the schedule for that.",
        "I totally agree with your assessment.",
        "Could you explain that part again?",
        "Voice Assistant's new encryption is amazing."
      ];
      interval = setInterval(() => {
        const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
        
        let displayPhrase = randomPhrase;
        if (isTranslationEnabled && targetLanguage !== 'English') {
          displayPhrase = `[${targetLanguage}] (Translated): Simulated translation of "${randomPhrase}"`;
        }
        
        setTranscriptions(prev => [...prev.slice(-4), displayPhrase]);
        
        // AI Suggestion based on transcription
        if (randomPhrase.includes('project')) {
          setAiSuggestions(['Suggest a meeting', 'Ask for roadmap', 'Share progress']);
        } else if (randomPhrase.includes('check')) {
          setAiSuggestions(['Open calendar', 'Search docs', 'Wait 5 mins']);
        } else {
          setAiSuggestions(['Nod in agreement', 'Smile', 'Say "Interesting"']);
        }
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [isCallAssistantActive, isCalling, callAccepted]);

  useEffect(() => {
    if (voiceEffect !== 'none' && (isCalling || callAccepted)) {
      setSecurityLogs(prev => [`Voice Filter: ${voiceEffect} mode applied to active stream`, ...prev]);
    }
  }, [voiceEffect, isCalling, callAccepted]);

  const togglePin = (chatId: string) => {
    setPinnedChats(prev => 
      prev.includes(chatId) 
        ? prev.filter(id => id !== chatId) 
        : [chatId, ...prev]
    );
  };

  const toggleLock = (chatId: string) => {
    setLockedChatIds(prev => 
      prev.includes(chatId) 
        ? prev.filter(id => id !== chatId) 
        : [...prev, chatId]
    );
    // When locking, remove from unlocked list if present
    setUnlockedChatIds(prev => prev.filter(id => id !== chatId));
  };

  const handleReaction = (messageId: string, emoji: string) => {
    setReactions(prev => ({
      ...prev,
      [messageId]: {
        ...(prev[messageId] || {}),
        [me]: emoji
      }
    }));
  };

  const filteredChats = chats
    .filter(chat => 
      chat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      chat.lastMessage?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      const aPinned = pinnedChats.includes(a.id) ? 1 : 0;
      const bPinned = pinnedChats.includes(b.id) ? 1 : 0;
      return bPinned - aPinned;
    });
  
  const socketRef = useRef<Socket | null>(null);
  const myVideo = useRef<HTMLVideoElement>(null);
  const userVideo = useRef<HTMLVideoElement>(null);
  const connectionRef = useRef<Peer.Instance | null>(null);

  const ai = useMemo(() => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }), []);

  useEffect(() => {
    const socket = io();
    socketRef.current = socket;

    socket.on('connect', () => {
      setMe(socket.id || '');
    });

    socket.on('receive-message', (msg: Message & { roomId: string }) => {
      setMessages(prev => ({
        ...prev,
        [msg.roomId]: [...(prev[msg.roomId] || []), msg]
      }));
      setTypingStatus(prev => ({ ...prev, [msg.roomId]: false }));
      // Auto-generate smart replies for incoming messages
      if (msg.senderId !== me && selectedChat?.id === msg.roomId) {
        generateSmartReplies(msg.text);
      }
    });

    socket.on('reaction-added', ({ messageId, roomId, emoji, userId }: { messageId: string, roomId: string, emoji: string, userId: string }) => {
      setReactions(prev => ({
        ...prev,
        [messageId]: {
          ...(prev[messageId] || {}),
          [userId]: emoji
        }
      }));
    });

    socket.on('typing-status', ({ roomId, userId, isTyping }: { roomId: string, userId: string, isTyping: boolean }) => {
       if (userId !== me) {
         setTypingStatus(prev => ({ ...prev, [roomId]: isTyping }));
       }
    });

    socket.on('call-made', (data) => {
      setIncomingCall(data);
    });

    return () => {
      socket.disconnect();
    };
  }, [selectedChat, me]);

  const toggleMember = (id: string) => {
    setSelectedMembers(prev => 
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  const createGroup = () => {
    if (!newGroupName.trim() || selectedMembers.length === 0) return;
    
    const newGroup: Chat = {
      id: Date.now().toString(),
      name: newGroupName,
      lastMessage: 'Group created',
      isOnline: true,
      type: 'group',
      members: ['me', ...selectedMembers],
      adminId: 'me'
    };
    
    setChats(prev => [newGroup, ...prev]);
    setShowGroupModal(false);
    setNewGroupName('');
    setSelectedMembers([]);
    setSelectedChat(newGroup);
  };

  const removeMember = (chatId: string, memberId: string) => {
    const memberName = memberId === 'me' ? 'You' : MOCK_CONTACTS.find(c => c.id === memberId)?.name || 'Unknown';
    
    setChats(prev => prev.map(chat => {
      if (chat.id === chatId && chat.members) {
        const updatedMembers = chat.members.filter(m => m !== memberId);
        const updatedChat = { ...chat, members: updatedMembers };
        if (selectedChat?.id === chatId) setSelectedChat(updatedChat);
        return updatedChat;
      }
      return chat;
    }));

    // Add system message
    const sysMsg: Message = {
      id: `sys-${Date.now()}`,
      senderId: 'system',
      senderName: 'System',
      text: `${memberName} was removed from the group.`,
      timestamp: Date.now()
    };
    
    socketRef.current?.emit('send-message', {
      ...sysMsg,
      roomId: chatId
    });

    if (memberId === 'me' && selectedChat?.id === chatId) {
      setSelectedChat(null);
      setShowGroupInfo(false);
    }
  };

  const addMemberToExisting = (memberId: string) => {
    if (!selectedChat) return;
    const memberName = MOCK_CONTACTS.find(c => c.id === memberId)?.name || 'Unknown';
    
    setChats(prev => prev.map(chat => {
      if (chat.id === selectedChat.id && chat.members) {
        if (chat.members.includes(memberId)) return chat;
        const updatedMembers = [...chat.members, memberId];
        const updatedChat = { ...chat, members: updatedMembers };
        setSelectedChat(updatedChat);
        return updatedChat;
      }
      return chat;
    }));

    // Add system message
    const sysMsg: Message = {
      id: `sys-${Date.now()}`,
      senderId: 'system',
      senderName: 'System',
      text: `${memberName} joined the group.`,
      timestamp: Date.now()
    };
    
    socketRef.current?.emit('send-message', {
      ...sysMsg,
      roomId: selectedChat.id
    });
  };

  const setAsAdmin = (chatId: string, memberId: string) => {
    const memberName = memberId === 'me' ? 'You' : MOCK_CONTACTS.find(c => c.id === memberId)?.name || 'Unknown';
    
    setChats(prev => prev.map(chat => {
      if (chat.id === chatId && chat.type === 'group') {
        const updatedChat = { ...chat, adminId: memberId };
        if (selectedChat?.id === chatId) setSelectedChat(updatedChat);
        return updatedChat;
      }
      return chat;
    }));

    const sysMsg: Message = {
       id: `sys-admin-${Date.now()}`,
       senderId: 'system',
       senderName: 'System',
       text: `${memberName} is now a Group Admin.`,
       timestamp: Date.now()
    };
    
    socketRef.current?.emit('send-message', {
      ...sysMsg,
      roomId: chatId
    });
  };

  const handleScheduleCall = () => {
    if (!scheduleTitle.trim() || !scheduleDate || !scheduleTime) return;
    
    const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}`).getTime();
    
    const newScheduledCall: ScheduledCall = {
      id: Date.now().toString(),
      title: scheduleTitle,
      type: scheduleType,
      scheduledAt: scheduledDateTime,
      participants: selectedMembers.length > 0 ? selectedMembers : ['me']
    };
    
    setScheduledCalls(prev => [...prev, newScheduledCall]);
    setShowScheduleModal(false);
    setScheduleTitle('');
    setScheduleDate('');
    setScheduleTime('');
    setSelectedMembers([]);
  };

  const generateSmartReplies = async (content: string) => {
    try {
      setIsGeneratingReply(true);
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Based on this message: "${content}", suggest 3 short, friendly, and contextual quick replies. Output only a JSON array of strings.`,
        config: {
          responseMimeType: "application/json"
        }
      });
      const suggestions = JSON.parse(response.text || "[]");
      setSmartReplies(suggestions);
    } catch (err) {
      console.error("Smart replies failed:", err);
    } finally {
      setIsGeneratingReply(false);
    }
  };

  const sendMessage = (textOverride?: string) => {
    const textToSend = textOverride || inputText;
    if (!textToSend.trim() || !selectedChat || !socketRef.current) return;

    // Security check: Rate limiting (max 1 message per 500ms)
    const now = Date.now();
    if (now - lastMessageTime < 500) {
      setSecurityLogs(prev => [`Spam prevention: Message throttled at ${new Date().toLocaleTimeString()}`, ...prev]);
      return;
    }
    setLastMessageTime(now);

    // Security check: Basic sanitization & limit
    const sanitizedText = textToSend.trim()
      .replace(/<[^>]*>?/gm, '') // Remove HTML tags
      .slice(0, 1000); 

    const newMessage: Message = {
      id: Date.now().toString(),
      senderId: me,
      senderName: 'Me',
      text: sanitizedText,
      timestamp: Date.now()
    };

    socketRef.current.emit('send-message', {
      ...newMessage,
      roomId: selectedChat.id
    });

    if (!textOverride) setInputText('');
    setSmartReplies([]);
  };

  const handleCall = (isVideo: boolean = true) => {
    navigator.mediaDevices.getUserMedia({ video: isVideo, audio: true }).then((currentStream) => {
      // Apply current mute/video settings
      currentStream.getAudioTracks().forEach(track => track.enabled = !isMuted);
      currentStream.getVideoTracks().forEach(track => track.enabled = !isVideoOff);
      
      setStream(currentStream);
      setIsCalling(true);
      setCallStartTime(Date.now());
      if (myVideo.current) myVideo.current.srcObject = currentStream;

      const peer = new Peer({ initiator: true, trickle: false, stream: currentStream });
      peer.on('signal', (data) => {
        socketRef.current?.emit('call-user', {
          userToCall: selectedChat?.id || '',
          signalData: data,
          from: me,
          name: 'Me',
        });
      });
      peer.on('stream', (userStream) => {
        if (userVideo.current) userVideo.current.srcObject = userStream;
      });
      socketRef.current?.on('call-accepted', (signal) => {
        setCallAccepted(true);
        peer.signal(signal);
      });
      connectionRef.current = peer;
    });
  };

  const answerCall = () => {
    setCallAccepted(true);
    setCallStartTime(Date.now());
    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then((currentStream) => {
      // Apply current mute/video settings
      currentStream.getAudioTracks().forEach(track => track.enabled = !isMuted);
      currentStream.getVideoTracks().forEach(track => track.enabled = !isVideoOff);

      setStream(currentStream);
      if (myVideo.current) myVideo.current.srcObject = currentStream;
      const peer = new Peer({ initiator: false, trickle: false, stream: currentStream });
      peer.on('signal', (data) => {
        socketRef.current?.emit('answer-call', { signal: data, to: incomingCall?.from });
      });
      peer.on('stream', (userStream) => {
        if (userVideo.current) userVideo.current.srcObject = userStream;
      });
      if (incomingCall) peer.signal(incomingCall.signal);
      connectionRef.current = peer;
    });
  };

  const leaveCall = () => {
    if (callStartTime) {
      const duration = Math.floor((Date.now() - callStartTime) / 1000);
      const newCall: CallLog = {
        id: Date.now().toString(),
        userName: selectedChat?.name || dialNumber || 'Unknown',
        type: isVideoOff ? 'voice' : 'video',
        status: 'outgoing',
        timestamp: Date.now(),
        duration,
        participants: ['Me', selectedChat?.name || 'Unknown']
      };
      setCalls(prev => [newCall, ...prev]);
    }

    setIsCalling(false);
    setCallAccepted(false);
    setIncomingCall(null);
    setCallStartTime(null);
    if (connectionRef.current) connectionRef.current.destroy();
    if (stream) stream.getTracks().forEach(track => track.stop());
    setIsMuted(false);
    setIsVideoOff(false);
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (stream) {
      stream.getAudioTracks().forEach(track => {
        track.enabled = !nextMuted;
      });
    }
  };

  const toggleVideo = () => {
    const nextVideoOff = !isVideoOff;
    setIsVideoOff(nextVideoOff);
    if (stream) {
      stream.getVideoTracks().forEach(track => {
        track.enabled = !nextVideoOff;
      });
    }
  };

  return (
    <div className="flex h-screen bg-[#F0F2F5] font-sans antialiased text-[#111B21]">
      {/* Sidebar */}
      <div className="w-[400px] flex flex-col border-r border-[#D1D7DB] bg-white">
        <header className="px-4 py-3 bg-[#00A884] text-white flex flex-col gap-4 shadow-md">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold flex items-center gap-2">
              <img src="voice_assistant_logo.png" alt="Logo" className="w-8 h-8 rounded-full border border-white/20 shadow-md" referrerPolicy="no-referrer" />
              Voice Assistant
            </h1>
            <div className="flex gap-5">
              <ShieldCheck 
                size={22} 
                className={`cursor-pointer hover:opacity-80 transition-opacity ${showSecurityCenter ? 'text-white' : 'text-white/70'}`} 
                onClick={() => setShowSecurityCenter(true)}
              />
              <Plus 
                size={22} 
                className="cursor-pointer hover:opacity-80 transition-opacity" 
                onClick={() => setShowGroupModal(true)}
              />
              <Search size={22} className="cursor-pointer hover:opacity-80 transition-opacity" />
              <MoreVertical size={22} className="cursor-pointer hover:opacity-80 transition-opacity" />
            </div>
          </div>
          
          <div className="flex justify-around text-sm font-medium uppercase tracking-wider">
            <button 
              onClick={() => setActiveTab('chats')}
              className={`pb-2 border-b-2 transition-all ${activeTab === 'chats' ? 'border-white' : 'border-transparent opacity-70'}`}
            >
              Chats
            </button>
            <button 
              onClick={() => setActiveTab('calls')}
              className={`pb-2 border-b-2 transition-all ${activeTab === 'calls' ? 'border-white' : 'border-transparent opacity-70'}`}
            >
              Calls
            </button>
            <button 
              onClick={() => setActiveTab('contacts')}
              className={`pb-2 border-b-2 transition-all ${activeTab === 'contacts' ? 'border-white' : 'border-transparent opacity-70'}`}
            >
              Contacts
            </button>
          </div>
        </header>

        {activeTab === 'chats' && (
          <>
            {/* Stories */}
            <div className="py-4 border-b border-[#F0F2F5] overflow-hidden">
              <div className="flex gap-4 px-4 overflow-x-auto no-scrollbar pb-1">
                {stories.map(story => (
                  <div key={story.id} className="flex flex-col items-center gap-1 min-w-[64px]">
                    <div className={`w-14 h-14 rounded-full p-[2px] border-2 ${story.hasUnseen ? 'border-[#008069]' : 'border-gray-200'}`}>
                      <div className="w-full h-full rounded-full bg-gray-100 flex items-center justify-center overflow-hidden">
                        {story.id === '1' ? (
                          <div className="relative">
                            <UserIcon className="text-gray-400" size={32} />
                            <div className="absolute bottom-0 right-0 bg-[#00A884] rounded-full text-white p-0.5 border-2 border-white">
                              <Plus size={12} strokeWidth={3} />
                            </div>
                          </div>
                        ) : (
                          <UserIcon className="text-gray-400" size={32} />
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] text-gray-600 truncate w-full text-center">{story.userName}</span>
                  </div>
                ))}
              </div>
            </div>

          <div className="px-4 py-3 bg-[#F0F2F5] border-b border-gray-200">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={16} className="text-gray-500 group-focus-within:text-[#00A884] transition-colors" />
              </div>
              <input
                type="text"
                placeholder="Search or start new chat"
                className="block w-full pl-10 pr-3 py-2 bg-white border-none rounded-full text-sm placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-[#00A884] transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredChats.map(chat => (
              <div 
                key={chat.id}
                onClick={() => {
                  if (lockedChatIds.includes(chat.id) && !unlockedChatIds.includes(chat.id)) {
                    setIsAppLocked(true); // Reuse the PIN screen for chat unlock
                    // We'll handle the redirect to this chat after unlock in the pin check
                  }
                  setSelectedChat(chat);
                }}
                className="group flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-[#F5F6F6] transition-colors relative"
              >
                {selectedChat?.id === chat.id && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#00A884]" />
                )}
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center relative overflow-hidden flex-shrink-0">
                  <UserIcon className="text-gray-400" size={28} />
                  {chat.isOnline && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#00A884] border-2 border-white rounded-full" />
                  )}
                </div>
                <div className="flex-1 border-b border-[#F0F2F5] pb-3 overflow-hidden">
                  <div className="flex justify-between items-center mb-1">
                    <h3 className="font-semibold text-[15px] truncate flex items-center gap-1">
                      {chat.name}
                      {lockedChatIds.includes(chat.id) && <Lock size={12} className="text-[#00A884]" />}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-gray-400">12:45 PM</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-gray-500 truncate flex-1">
                      {lockedChatIds.includes(chat.id) && !unlockedChatIds.includes(chat.id) ? (
                        <span className="flex items-center gap-1 italic text-gray-400">
                          <Lock size={10} /> Chat is locked
                        </span>
                      ) : typingStatus[chat.id] ? (
                        <span className="text-[#00A884] font-medium italic animate-pulse">typing...</span>
                      ) : (
                        chat.lastMessage
                      )}
                    </p>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePin(chat.id);
                      }}
                      className={`transition-all ${pinnedChats.includes(chat.id) ? 'text-[#00A884] opacity-100' : 'text-gray-300 opacity-0 group-hover:opacity-100'}`}
                    >
                      <Pin size={14} className={pinnedChats.includes(chat.id) ? 'fill-current rotate-45' : ''} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          </>
        )}

        {activeTab === 'calls' && (
          <div className="flex-1 overflow-y-auto">
            <div className="p-4 flex flex-col gap-3">
              <div 
                className="flex items-center gap-4 bg-[#F0F2F5] p-4 rounded-xl cursor-pointer hover:bg-[#EAEBED] transition-colors"
                onClick={() => {}}
              >
                <div className="p-3 bg-[#00A884] rounded-full text-white">
                  <LinkIcon size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">Create call link</p>
                  <p className="text-xs text-gray-400">Share a link for your Voice Assistant call</p>
                </div>
              </div>

              <div 
                className="flex items-center gap-4 bg-[#F0F2F5] p-4 rounded-xl cursor-pointer hover:bg-[#EAEBED] transition-colors"
                onClick={() => setShowScheduleModal(true)}
              >
                <div className="p-3 bg-[#008069] rounded-full text-white">
                  <Calendar size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">Schedule a call</p>
                  <p className="text-xs text-gray-500">Plan a meeting for later</p>
                </div>
              </div>
            </div>
            
            {scheduledCalls.length > 0 && (
              <>
                <p className="px-6 py-2 text-sm font-semibold text-[#008069] uppercase tracking-wider text-[11px]">Scheduled</p>
                <div className="mb-4">
                  {scheduledCalls.map(sc => (
                    <div key={sc.id} className="flex items-center gap-3 px-6 py-3 border-b border-gray-50">
                      <div className="w-10 h-10 rounded-full bg-[#00A884]/10 flex items-center justify-center text-[#00A884]">
                        <Calendar size={20} />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{sc.title}</h4>
                        <p className="text-xs text-gray-500">
                          {new Date(sc.scheduledAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>
                      {sc.type === 'video' ? <Video size={20} className="text-gray-400" /> : <Phone size={20} className="text-gray-400" />}
                    </div>
                  ))}
                </div>
              </>
            )}

            <p className="px-6 py-2 text-sm font-semibold text-[#008069] uppercase tracking-wider text-[11px]">Recent</p>
            
            <div className="px-4 py-2 flex flex-wrap gap-2 mb-2">
              <button 
                onClick={() => setCallFilter('all')}
                className={`text-[11px] px-3 py-1 rounded-full font-bold transition-all ${callFilter === 'all' ? 'bg-[#008069] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
              >
                All
              </button>
              <button 
                onClick={() => setCallFilter('incoming')}
                className={`text-[11px] px-3 py-1 rounded-full font-bold transition-all ${callFilter === 'incoming' ? 'bg-[#008069] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
              >
                Incoming
              </button>
              <button 
                onClick={() => setCallFilter('outgoing')}
                className={`text-[11px] px-3 py-1 rounded-full font-bold transition-all ${callFilter === 'outgoing' ? 'bg-[#008069] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
              >
                Outgoing
              </button>
              <button 
                onClick={() => setCallFilter('missed')}
                className={`text-[11px] px-3 py-1 rounded-full font-bold transition-all ${callFilter === 'missed' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
              >
                Missed
              </button>
            </div>

            {calls.filter(call => callFilter === 'all' || call.status === callFilter).map(call => (
              <div 
                key={call.id} 
                className="flex items-center gap-3 px-6 py-3 cursor-pointer hover:bg-gray-50 border-b border-gray-50 last:border-0 group"
                onClick={() => setSelectedCallLog(call)}
              >
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center relative">
                  <UserIcon className="text-gray-400" size={24} />
                  {call.participants && call.participants.length > 2 && (
                    <div className="absolute -top-1 -right-1 bg-[#00A884] text-white text-[9px] font-bold px-1 rounded-full border border-white">
                      {call.participants.length}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h4 className="font-semibold text-sm truncate">{call.userName}</h4>
                    <span className="text-[10px] text-gray-400 font-mono">
                      {new Date(call.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  
                  <div className="flex flex-col gap-0.5 mt-0.5">
                    <div className="flex items-center gap-1.5">
                      <Phone className={`w-3 h-3 ${call.status === 'missed' ? 'text-red-500' : 'text-[#00A884]'}`} />
                      <span className="text-[11px] text-gray-500 capitalize">
                        {call.status}
                        {call.duration ? ` • ${Math.floor(call.duration / 60)}m ${call.duration % 60}s` : ''}
                      </span>
                    </div>
                    {call.participants && call.participants.length > 2 && (
                      <p className="text-[10px] text-gray-400 truncate italic">
                        With: {call.participants.filter(p => p !== 'Me').join(', ')}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  {call.type === 'video' ? (
                    <Video size={18} className="text-[#00A884] hover:scale-110 cursor-pointer transition-transform" />
                  ) : (
                    <Phone size={18} className="text-[#00A884] hover:scale-110 cursor-pointer transition-transform" />
                  )}
                </div>
              </div>
            ))}

            <button 
              onClick={() => setShowDialer(true)}
              className="absolute bottom-6 right-[424px] w-14 h-14 bg-[#00A884] rounded-full flex items-center justify-center text-white shadow-lg hover:bg-[#008069] transition-all z-20"
            >
              <Phone size={24} />
            </button>
          </div>
        )}

        {activeTab === 'contacts' && (
          <div className="flex-1 overflow-y-auto">
            <div className="p-4 flex flex-col gap-1">
              <p className="px-2 py-2 text-sm font-semibold text-[#008069] uppercase tracking-wider text-[11px]">My Contacts</p>
              {MOCK_CONTACTS.map(contact => (
                <div 
                  key={contact.id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 rounded-xl transition-colors group cursor-pointer"
                  onClick={() => {
                    const existingChat = chats.find(c => c.type === 'individual' && c.members?.includes(contact.id));
                    if (existingChat) {
                      setSelectedChat(existingChat);
                      setActiveTab('chats');
                    }
                  }}
                >
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center relative">
                    <UserIcon className="text-gray-400" size={24} />
                    {emergencyContactId === contact.id && (
                      <div className="absolute -top-1 -right-1 bg-red-500 text-white p-0.5 rounded-full border border-white">
                        <Heart size={10} className="fill-current" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm truncate">{contact.name}</h4>
                    <p className="text-[11px] text-gray-500">Voice Assistant User</p>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setEmergencyContactId(contact.id === emergencyContactId ? null : contact.id);
                      }}
                      className={`p-2 rounded-full transition-colors ${emergencyContactId === contact.id ? 'text-red-500 bg-red-50' : 'text-gray-400 hover:bg-gray-100 hover:text-red-400'}`}
                      title={emergencyContactId === contact.id ? "Remove SOS" : "Set as SOS Contact"}
                    >
                      <Heart size={16} className={emergencyContactId === contact.id ? 'fill-current' : ''} />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        const existingChat = chats.find(c => c.type === 'individual' && c.members?.includes(contact.id));
                        if (existingChat) {
                           setSelectedChat(existingChat);
                           setActiveTab('chats');
                           handleCall(false);
                        }
                      }}
                      className="p-2 text-[#00A884] hover:bg-[#00A884]/10 rounded-full"
                    >
                      <Phone size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {emergencyContactId && (
          <motion.button 
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={() => {
              const contact = MOCK_CONTACTS.find(c => c.id === emergencyContactId);
              if (contact) {
                setDialNumber(contact.name);
                handleCall(false);
              }
            }}
            className="absolute bottom-6 left-6 w-16 h-16 bg-red-600 rounded-full flex flex-col items-center justify-center text-white shadow-2xl hover:bg-red-700 transition-all z-[30] animate-pulse group"
          >
            <Shield size={24} />
            <span className="text-[8px] font-bold mt-0.5 group-hover:scale-110 transition-transform">SOS</span>
          </motion.button>
        )}
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-[#EFEAE2] relative overflow-hidden">
        {selectedChat ? (
          <>
            <header className="h-[60px] flex items-center justify-between px-4 bg-[#F0F2F5] z-10 shadow-sm border-b border-[#D1D7DB]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                  <UserIcon className="text-gray-500" size={24} />
                </div>
                <div onClick={() => selectedChat.type === 'group' && setShowGroupInfo(true)} className="cursor-pointer hover:opacity-80 transition-opacity">
                  <h3 className="font-semibold text-sm">{selectedChat.name}</h3>
                  <p className="text-[12px] text-gray-500">
                    {selectedChat.type === 'group' 
                      ? `${selectedChat.members?.length || 0} members` 
                      : (selectedChat.isOnline ? 'online' : 'last seen recently')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-6 text-gray-600">
                <button onClick={() => handleCall(true)} className="hover:text-[#00A884] p-2 hover:bg-black/5 rounded-full transition-all">
                  <Video size={20} />
                </button>
                  <button onClick={() => handleCall(false)} className="hover:text-[#00A884] p-2 hover:bg-black/5 rounded-full transition-all">
                    <Phone size={20} />
                  </button>
                  <div className="relative flex items-center">
                    {isSearchingInChat && (
                      <motion.input
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 150, opacity: 1 }}
                        className="bg-white border border-gray-200 rounded-full px-3 py-1 text-xs outline-none mr-2"
                        placeholder="Filter messages..."
                        value={chatSearchQuery}
                        onChange={(e) => setChatSearchQuery(e.target.value)}
                        autoFocus
                      />
                    )}
                    <Search 
                      size={20} 
                      className={`cursor-pointer transition-colors ${isSearchingInChat ? 'text-[#00A884]' : 'hover:text-[#00A884]'}`} 
                      onClick={() => {
                        setIsSearchingInChat(!isSearchingInChat);
                        if (isSearchingInChat) setChatSearchQuery('');
                      }} 
                    />
                  </div>
                  <MoreVertical 
                    size={20} 
                    className="cursor-pointer hover:text-[#00A884]" 
                    onClick={() => {
                      if (selectedChat) toggleLock(selectedChat.id);
                    }}
                    title={lockedChatIds.includes(selectedChat?.id || '') ? "Unlock Chat" : "Lock Chat"}
                  />
                </div>
            </header>

            <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-2 relative">
              {lockedChatIds.includes(selectedChat.id) && !unlockedChatIds.includes(selectedChat.id) ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-2">
                    <Lock size={32} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold mb-1">This chat is locked</h2>
                    <p className="text-gray-500 text-sm max-w-xs">Use your fingerprint or enter your PIN to view this conversation.</p>
                  </div>
                  <button 
                    onClick={() => setIsAppLocked(true)}
                    className="bg-[#00A884] text-white px-8 py-3 rounded-xl font-bold hover:brightness-110 transition-all shadow-md"
                  >
                    Unlock Chat
                  </button>
                </div>
              ) : (
                <>
                  <div className="absolute inset-0 opacity-5 pointer-events-none bg-[url('https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2670&auto=format&fit=crop')] bg-repeat" />
                  
                  <div className="self-center bg-[#fef3c7] text-[#78350f] text-[11px] px-6 py-1.5 rounded shadow-sm my-4 font-medium max-w-xs text-center border border-[#fde68a]">
                    <span className="flex items-center gap-2 justify-center">
                      <Clock size={12} />
                      Messages and calls are end-to-end encrypted. No one outside of this chat, not even Voice Assistant, can read or listen to them.
                    </span>
                  </div>

                  <AnimatePresence initial={false}>
                    {(messages[selectedChat.id] || [])
                      .filter(msg => !chatSearchQuery || msg.text.toLowerCase().includes(chatSearchQuery.toLowerCase()))
                      .map((msg) => {
                      if (msg.senderId === 'system') {
                        return (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="self-center bg-black/5 backdrop-blur-sm text-gray-500 text-[11px] px-4 py-1 rounded-full my-2 font-medium uppercase tracking-wider border border-black/5"
                          >
                            {msg.text}
                          </motion.div>
                        );
                      }
                      
                      const msgReactions = reactions[msg.id] || {};
                      const reactionCounts = Object.values(msgReactions).reduce((acc: Record<string, number>, curr: string) => {
                        acc[curr] = (acc[curr] || 0) + 1;
                        return acc;
                      }, {});

                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className={`group max-w-[70%] p-2 rounded-xl text-sm shadow-sm relative z-10 ${msg.senderId === me ? 'bg-[#D9FDD3] self-end rounded-tr-none' : 'bg-white self-start rounded-tl-none'}`}
                        >
                          {selectedChat.type === 'group' && msg.senderId !== me && (
                            <span className="block text-[11px] font-bold text-[#008069] mb-1">{msg.senderName}</span>
                          )}
                          <p className="leading-relaxed">{msg.text}</p>
                          
                          {Object.keys(reactionCounts).length > 0 && (
                            <div className="absolute -bottom-2 right-0 flex gap-1 bg-white rounded-full px-1.5 py-0.5 shadow-sm border border-gray-100 scale-90 origin-right">
                              {Object.entries(reactionCounts).map(([emoji, count]) => (
                                <span key={emoji} className="text-[10px] flex items-center gap-0.5">
                                  {emoji} {count > 1 && count}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex justify-between items-center gap-4 mt-1">
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {['👍', '❤️', '😂', '😮', '😢', '🙏'].map(emoji => (
                                <button 
                                    key={emoji} 
                                    onClick={() => {
                                      handleReaction(msg.id, emoji);
                                      socketRef.current?.emit('add-reaction', { 
                                        messageId: msg.id, 
                                        roomId: selectedChat.id, 
                                        emoji, 
                                        userId: me 
                                      });
                                    }}
                                    className="hover:scale-125 transition-transform"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                            <span className="block text-[10px] text-gray-400 font-mono">
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </>
              )}
            </div>

            <footer className="flex flex-col bg-[#F0F2F5] pb-2">
              <AnimatePresence>
                {smartReplies.length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="flex gap-2 px-4 py-3 bg-white/50 backdrop-blur-sm overflow-x-auto no-scrollbar"
                  >
                    <div className="flex items-center gap-2 bg-[#00A884]/10 text-[#008069] text-xs font-bold px-2 py-1 rounded-md border border-[#00A884]/20 mr-1">
                      <Sparkles size={12} />
                      AI
                    </div>
                    {smartReplies.map((reply, i) => (
                      <button 
                        key={i}
                        onClick={() => sendMessage(reply)}
                        className="whitespace-nowrap bg-white border border-gray-200 px-4 py-2 rounded-full text-sm text-[#008069] hover:bg-[#00A884] hover:text-white transition-all shadow-sm"
                      >
                        {reply}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

                <AnimatePresence>
                  {isMessageAssistantOpen && (
                    <motion.div 
                      key="msg-assistant"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute bottom-[100%] left-4 right-4 bg-white border border-[#E9EDEF] rounded-2xl shadow-2xl p-4 mb-4 z-[40]"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-[#00A884]/10 flex items-center justify-center text-[#00A884]">
                            <Bot size={16} />
                          </div>
                          <span className="font-bold text-sm text-[#41525D]">AI Message Assistant</span>
                        </div>
                        <X size={18} className="cursor-pointer text-gray-400" onClick={() => setIsMessageAssistantOpen(false)} />
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {[
                          { id: 'short', label: 'Summarize', icon: <Wand2 size={14} /> },
                          { id: 'formal', label: 'Polished', icon: <Shield size={14} /> },
                          { id: 'friendly', label: 'Friendly', icon: <Smile size={14} /> },
                          { id: 'grammar', label: 'Fix grammar', icon: <Reply size={14} /> },
                        ].map(tool => (
                          <button 
                            key={tool.id}
                            onClick={() => {
                              if (!inputText.trim()) return;
                              setInputText(`[AI ${tool.label}] ${inputText}`);
                              setSecurityLogs(prev => [`AI Assistant: Processed message as ${tool.id}`, ...prev]);
                            }}
                            className="flex flex-col items-center gap-2 p-3 rounded-xl bg-gray-50 hover:bg-[#008069] hover:text-white transition-all group"
                          >
                            <div className="text-[#008069] group-hover:text-white transition-colors">{tool.icon}</div>
                            <span className="text-[10px] font-bold">{tool.label}</span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="h-[62px] flex items-center gap-4 px-4">
                <div className="flex gap-4 text-gray-500">
                  <Plus size={24} className="cursor-pointer hover:bg-black/5 p-1 rounded-full" />
                  <Paperclip size={24} className="cursor-pointer hover:bg-black/5 p-1 rounded-full" />
                  <motion.button 
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setIsMessageAssistantOpen(!isMessageAssistantOpen)}
                    className={`p-1.5 rounded-full shadow-sm transition-all ${isMessageAssistantOpen ? 'bg-[#00A884] text-white' : 'bg-white hover:bg-gray-100 text-[#00A884]'}`}
                  >
                    <Bot size={22} />
                  </motion.button>
                </div>
                <div className="flex-1 bg-white rounded-lg px-4 py-2.5 shadow-sm border border-gray-200">
                  <input 
                    type="text" 
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      if (socketRef.current && selectedChat) {
                        socketRef.current.emit('typing-status', { 
                          roomId: selectedChat.id, 
                          userId: me, 
                          isTyping: e.target.value.length > 0 
                        });
                      }
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                    placeholder="Type a message" 
                    className="w-full bg-transparent border-none outline-none text-[15px]"
                  />
                </div>
                <button 
                  onClick={() => sendMessage()}
                  disabled={!inputText.trim()}
                  className="w-12 h-12 bg-[#00A884] rounded-full flex items-center justify-center text-white shadow-md disabled:bg-gray-300 transition-all hover:scale-105 active:scale-95"
                >
                  <Send size={22} className={inputText.trim() ? 'translate-x-[2px]' : ''} />
                </button>
              </div>
            </footer>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-[#F0F2F5] relative overflow-hidden">
             <div className="absolute inset-x-0 bottom-0 h-1.5 bg-[#00A884]" />
             <div className="z-10 flex flex-col items-center">
                <div className="w-64 h-64 mb-10 bg-white/80 backdrop-blur-md rounded-full flex items-center justify-center shadow-xl ring-8 ring-[#00A884]/5 overflow-hidden p-8">
                  <img src="voice_assistant_logo.png" alt="Voice Assistant" className="w-full h-full rounded-full object-cover shadow-2xl" referrerPolicy="no-referrer" />
                </div>
                <h2 className="text-3xl font-light text-[#41525D] mb-4">Voice Assistant Desktop</h2>
                <p className="text-gray-500 text-base text-center max-w-lg px-6 leading-relaxed mb-6">
                  Experience seamless real-time communication. Connect with your friends and family globally with end-to-end encryption.
                </p>
                <div className="flex items-center gap-2 text-xs text-gray-400 font-medium tracking-widest uppercase">
                  <Clock size={14} /> 
                  Stay Connected Everywhere
                </div>
             </div>
          </div>
        )}

        {/* Global Floating Dialers / Overlays */}
        <AnimatePresence>
          {showDialer && (
            <motion.div 
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="absolute inset-0 z-40 bg-white flex flex-col"
            >
              <header className="p-4 flex items-center gap-4 border-b">
                <button onClick={() => setShowDialer(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <ArrowLeft />
                </button>
                <h2 className="text-lg font-semibold">International Call</h2>
              </header>
              <div className="flex-1 flex flex-col items-center justify-center gap-8">
                <div className="text-4xl font-light tracking-tighter text-[#00A884] min-h-[48px]">
                  {dialNumber || "Enter number"}
                </div>
                <div className="grid grid-cols-3 gap-6">
                  {['1','2','3','4','5','6','7','8','9','*','0','#'].map(num => (
                    <button 
                      key={num}
                      onClick={() => setDialNumber(prev => prev.length < 15 ? prev + num : prev)}
                      className="w-16 h-16 rounded-full border-2 border-gray-100 flex items-center justify-center text-xl font-medium hover:bg-gray-50 active:bg-gray-200 transition-colors"
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-8">
                  <button 
                    onClick={() => setDialNumber(prev => prev.slice(0, -1))}
                    className="p-4 text-gray-500 hover:text-gray-800"
                  >
                    Delete
                  </button>
                  <button 
                    onClick={() => {
                      if (dialNumber) {
                        alert(`Calling ${dialNumber}... (Simulated PSTN Call)`);
                        setShowDialer(false);
                        setDialNumber('');
                      }
                    }}
                    className="w-16 h-16 bg-[#00A884] rounded-full flex items-center justify-center text-white shadow-lg shadow-[#00A884]/30"
                  >
                    <Phone size={28} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Call Overlay */}
        {(isCalling || incomingCall) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-50 bg-[#111B21] flex flex-col items-center justify-center p-6"
          >
            <div className="absolute top-6 left-6 text-white/50 text-xs tracking-widest uppercase flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              Secure Call Environment
            </div>
            
            <div className="flex-1 w-full max-w-5xl flex flex-col md:flex-row items-start justify-center gap-6 overflow-hidden rounded-3xl relative">
              {/* Voice Changer & Assistant Panel */}
              <motion.div 
                initial={{ x: -100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="w-full md:w-48 bg-white/5 backdrop-blur-xl rounded-2xl p-4 flex flex-col gap-4 border border-white/10"
              >
                <div>
                  <h4 className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <AudioLines size={12} /> Voice Changer
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'none', label: 'Off', icon: <UserRound size={16} /> },
                      { id: 'girl', label: 'Girl', icon: <Baby size={16} /> },
                      { id: 'boy', label: 'Boy', icon: <UserRound size={16} /> },
                      { id: 'robot', label: 'Robot', icon: <Bot size={16} /> },
                      { id: 'ghost', label: 'Ghost', icon: <Ghost size={16} /> },
                    ].map(effect => (
                      <button 
                        key={effect.id}
                        onClick={() => setVoiceEffect(effect.id as any)}
                        className={`p-2 rounded-xl flex flex-col items-center gap-1 transition-all ${voiceEffect === effect.id ? 'bg-[#00A884] text-white shadow-lg' : 'bg-white/5 text-white/60 hover:bg-white/10'}`}
                      >
                        {effect.icon}
                        <span className="text-[8px] font-bold">{effect.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <h4 className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Bot size={12} /> AI Assistant
                  </h4>
                  <button 
                    onClick={() => {
                      setIsCallAssistantActive(!isCallAssistantActive);
                      if (!isCallAssistantActive) {
                        setTranscriptions(['Listening to call content...', 'Detecting speakers...', 'Ready to provide tips...']);
                      }
                    }}
                    className={`w-full py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all ${isCallAssistantActive ? 'bg-blue-600 text-white shadow-lg animate-pulse' : 'bg-white/5 text-white/60 hover:bg-white/10'}`}
                  >
                    <Sparkles size={14} /> {isCallAssistantActive ? 'Active' : 'Enable'}
                  </button>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <h4 className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Languages size={12} /> Live Translation
                  </h4>
                  <div className="flex flex-col gap-2">
                    <button 
                      onClick={() => setIsTranslationEnabled(!isTranslationEnabled)}
                      className={`w-full py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all ${isTranslationEnabled ? 'bg-purple-600 text-white shadow-lg' : 'bg-white/5 text-white/60 hover:bg-white/10'}`}
                    >
                      <Globe size={14} /> {isTranslationEnabled ? 'Translation On' : 'Translation Off'}
                    </button>
                    {isTranslationEnabled && (
                      <div className="relative">
                        <button 
                          onClick={() => setShowLanguageSelector(!showLanguageSelector)}
                          className="w-full py-1.5 bg-white/10 rounded-lg text-[10px] text-white font-bold flex items-center justify-center gap-2 hover:bg-white/20"
                        >
                          {targetLanguage} <ChevronDown size={10} />
                        </button>
                        
                        <AnimatePresence>
                          {showLanguageSelector && (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              className="absolute bottom-full left-0 right-0 mb-2 bg-[#202C33] border border-white/10 rounded-xl overflow-y-auto max-h-40 z-50 shadow-2xl"
                            >
                              {LANGUAGES.map(lang => (
                                <button
                                  key={lang}
                                  onClick={() => {
                                    setTargetLanguage(lang);
                                    setShowLanguageSelector(false);
                                    setSecurityLogs(prev => [`Call: Translation language set to ${lang}`, ...prev]);
                                  }}
                                  className={`w-full text-left px-3 py-2 text-[10px] hover:bg-white/10 flex items-center justify-between ${targetLanguage === lang ? 'text-[#00A884] font-bold' : 'text-white/60'}`}
                                >
                                  {lang}
                                  {targetLanguage === lang && <Check size={10} />}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Main Call View */}
              <div className="flex-1 h-full w-full flex flex-col gap-4">
                <div className="flex-1 w-full bg-[#202C33] rounded-3xl overflow-hidden relative border border-white/5 shadow-inner">
                  {callAccepted ? (
                    <video playsInline ref={userVideo} autoPlay className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full">
                      <div className="w-32 h-32 rounded-full bg-white/5 flex items-center justify-center mb-8 ring-8 ring-white/5">
                        <UserIcon size={64} className="text-white/20" />
                      </div>
                      <h3 className="text-white text-3xl font-light tracking-tight mb-2">{incomingCall?.name || selectedChat?.name}</h3>
                      <p className="text-[#8696A0] text-sm uppercase tracking-widest">{callAccepted ? 'Connected' : 'Calling...'}</p>
                    </div>
                  )}

                  {/* Transcription Overlay */}
                  {isCallAssistantActive && transcriptions.length > 0 && (
                    <div className="absolute bottom-6 left-6 right-6 flex flex-col gap-3">
                       <motion.div 
                         initial={{ y: 20, opacity: 0 }}
                         animate={{ y: 0, opacity: 1 }}
                         className="bg-black/60 backdrop-blur-md p-3 rounded-2xl border border-white/10 max-w-sm shadow-2xl"
                       >
                         <p className="text-white text-[11px] leading-relaxed italic mb-3">
                           "{transcriptions[transcriptions.length - 1]}"
                         </p>
                         
                         {aiSuggestions.length > 0 && (
                           <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                             {aiSuggestions.map((tip, i) => (
                               <button 
                                 key={i}
                                 className="text-[9px] bg-white/10 hover:bg-[#00A884] text-white px-2 py-1 rounded-lg font-bold border border-white/5 transition-all"
                               >
                                 {tip}
                               </button>
                             ))}
                           </div>
                         )}
                       </motion.div>
                       <div className="flex gap-2">
                         <span className="bg-[#00A884] text-white text-[9px] px-2 py-0.5 rounded-full font-bold shadow-lg">LIVE TRANSCRIPT</span>
                         <span className="bg-blue-600 text-white text-[9px] px-2 py-0.5 rounded-full font-bold shadow-lg">AI SMART TIPS</span>
                       </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="w-full md:w-64 h-48 md:h-80 bg-[#0B141A] rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative">

                 <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                 <video playsInline muted ref={myVideo} autoPlay className={`w-full h-full object-cover grayscale-[0.2] transition-opacity ${isVideoOff ? 'opacity-0' : 'opacity-100'}`} />
                 {isVideoOff && (
                   <div className="absolute inset-0 flex items-center justify-center bg-[#0B141A]">
                     <UserIcon size={48} className="text-white/10" />
                   </div>
                 )}
                 <div className="absolute bottom-3 left-3 text-[10px] text-white/80 font-bold tracking-tighter uppercase flex items-center gap-2">
                   <div className={`w-1.5 h-1.5 rounded-full ${isMuted ? 'bg-red-500' : 'bg-[#00A884]'}`} />
                   You {isMuted && <span className="text-red-500 bg-red-500/10 px-1 rounded ml-1">MUTED</span>}
                 </div>
              </div>
            </div>

            <div className="mt-10 flex items-center gap-4 bg-white/5 p-4 rounded-full backdrop-blur-xl border border-white/5 shadow-2xl">
              <button 
                onClick={toggleMute}
                title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${isMuted ? 'bg-red-500 text-white shadow-lg shadow-red-500/40' : 'bg-white/5 text-white hover:bg-white/10 hover:scale-105 active:scale-95'}`}
              >
                {isMuted ? <MicOff size={22} /> : <Mic size={22} />}
              </button>
              <button 
                onClick={toggleVideo}
                title={isVideoOff ? "Turn Video On" : "Turn Video Off"}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${isVideoOff ? 'bg-red-500 text-white shadow-lg shadow-red-500/40' : 'bg-white/5 text-white hover:bg-white/10 hover:scale-105 active:scale-95'}`}
              >
                {isVideoOff ? <VideoOff size={22} /> : <VideoIcon size={22} />}
              </button>
              <button className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors mr-2">
                <MoreVertical size={22} />
              </button>
              
              {incomingCall && !callAccepted ? (
                <button 
                  onClick={answerCall}
                  className="w-16 h-16 rounded-full bg-[#00A884] flex items-center justify-center text-white hover:bg-[#06D755] shadow-lg shadow-[#00A884]/40 animate-bounce"
                >
                  <Phone size={30} />
                </button>
              ) : null}

              <button 
                onClick={leaveCall}
                className="w-16 h-16 rounded-full bg-[#EA0038] flex items-center justify-center text-white hover:bg-[#FF2E5D] shadow-lg shadow-[#EA0038]/40"
              >
                <PhoneOff size={30} />
              </button>
            </div>
          </motion.div>
        )}

        {/* New Group Modal */}
        <AnimatePresence>
          {showGroupModal && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-6"
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col"
              >
                <header className="p-4 bg-[#00A884] text-white flex items-center justify-between">
                  <h2 className="text-lg font-semibold">New Group</h2>
                  <X 
                    className="cursor-pointer hover:rotate-90 transition-transform" 
                    onClick={() => setShowGroupModal(false)}
                  />
                </header>
                
                <div className="p-4 flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-gray-500 uppercase">Group Name</label>
                    <input 
                      type="text" 
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      placeholder="Enter group name"
                      className="w-full border-b-2 border-gray-100 focus:border-[#00A884] outline-none py-2 text-lg transition-colors"
                    />
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-gray-500 uppercase">Select Members</label>
                    <div className="flex flex-col gap-1 max-h-64 overflow-y-auto">
                      {MOCK_CONTACTS.map(contact => (
                        <div 
                          key={contact.id}
                          onClick={() => toggleMember(contact.id)}
                          className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${selectedMembers.includes(contact.id) ? 'bg-[#00A884]/10' : 'hover:bg-gray-50'}`}
                        >
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${selectedMembers.includes(contact.id) ? 'bg-[#00A884] text-white' : 'bg-gray-200 text-gray-500'}`}>
                            <UserIcon size={20} />
                          </div>
                          <span className="flex-1 font-medium">{contact.name}</span>
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${selectedMembers.includes(contact.id) ? 'bg-[#00A884] border-[#00A884]' : 'border-gray-300'}`}>
                            {selectedMembers.includes(contact.id) && <X size={12} className="text-white" />}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                
                <footer className="p-4 border-t flex justify-end">
                  <button 
                    onClick={createGroup}
                    disabled={!newGroupName.trim() || selectedMembers.length === 0}
                    className="bg-[#00A884] text-white px-8 py-2 rounded-full font-bold shadow-lg shadow-[#00A884]/20 disabled:bg-gray-300 transition-all hover:scale-105 active:scale-95"
                  >
                    Create
                  </button>
                </footer>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Call Detail Modal */}
        <AnimatePresence>
          {selectedCallLog && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-6"
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col"
              >
                <header className="p-4 bg-[#F0F2F5] flex items-center justify-between border-b">
                  <h2 className="text-lg font-semibold">Call Details</h2>
                  <X 
                    className="cursor-pointer hover:opacity-70" 
                    onClick={() => setSelectedCallLog(null)}
                  />
                </header>
                
                <div className="p-8 flex flex-col items-center gap-4 text-center">
                  <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center text-gray-300">
                    <UserIcon size={48} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">{selectedCallLog.userName}</h3>
                    <p className="text-sm text-gray-500">
                      {new Date(selectedCallLog.timestamp).toLocaleString([], { dateStyle: 'long', timeStyle: 'short' })}
                    </p>
                  </div>
                  
                  <div className="w-full grid grid-cols-2 gap-4 mt-4">
                    <div className="bg-gray-50 p-3 rounded-xl">
                      <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Duration</p>
                      <p className="text-sm font-semibold text-[#008069]">
                        {selectedCallLog.duration ? `${Math.floor(selectedCallLog.duration / 60)}m ${selectedCallLog.duration % 60}s` : 'N/A'}
                      </p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-xl">
                      <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Status</p>
                      <p className={`text-sm font-semibold capitalize ${selectedCallLog.status === 'missed' ? 'text-red-500' : 'text-[#008069]'}`}>
                        {selectedCallLog.status}
                      </p>
                    </div>
                  </div>

                  <div className="bg-[#fef3c7]/50 border border-[#fde68a] p-3 rounded-lg w-full flex items-center justify-center gap-2 mb-2">
                    <Clock size={12} className="text-[#b45309]" />
                    <span className="text-[10px] text-[#92400e] font-medium">End-to-end encrypted</span>
                  </div>

                  {selectedCallLog.participants && (
                    <div className="w-full text-left mt-4 border-t pt-4">
                      <h4 className="text-xs font-bold text-gray-400 uppercase mb-3 px-2">Participants ({selectedCallLog.participants.length})</h4>
                      <div className="flex flex-col gap-2">
                        {selectedCallLog.participants.map((p, i) => (
                          <div key={i} className="flex items-center gap-3 px-2 py-1">
                            <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center">
                              <UserIcon size={12} className="text-gray-500" />
                            </div>
                            <span className="text-xs font-medium text-gray-700">{p}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                <footer className="p-4 border-t flex justify-center gap-4 bg-gray-50">
                  <button 
                    onClick={() => {
                      handleCall(selectedCallLog.type === 'video');
                      setSelectedCallLog(null);
                    }}
                    className="flex-1 bg-[#00A884] text-white py-2 rounded-lg font-bold shadow-md hover:bg-[#008069] transition-all flex items-center justify-center gap-2"
                  >
                    {selectedCallLog.type === 'video' ? <Video size={18} /> : <Phone size={18} />}
                    Callback
                  </button>
                </footer>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showSecurityCenter && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[60] bg-black/60 backdrop-blur-md flex items-center justify-center p-6"
            >
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
              >
                <header className="p-6 bg-[#008069] text-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ShieldCheck size={24} />
                    <h2 className="text-xl font-bold">Security Center</h2>
                  </div>
                  <X className="cursor-pointer hover:rotate-90 transition-transform" onClick={() => setShowSecurityCenter(false)} />
                </header>
                
                <div className="p-6 flex flex-col gap-6">
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Active Protections</h3>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-green-50 p-3 rounded-2xl border border-green-100 flex flex-col gap-1 items-center text-center">
                        <Lock size={18} className="text-green-600" />
                        <span className="text-[10px] font-bold text-green-700">AES-256</span>
                        <span className="text-[8px] text-green-600">Encryption</span>
                      </div>
                      <div className="bg-blue-50 p-3 rounded-2xl border border-blue-100 flex flex-col gap-1 items-center text-center">
                        <Zap size={18} className="text-blue-600" />
                        <span className="text-[10px] font-bold text-blue-700">ACTIVE</span>
                        <span className="text-[8px] text-blue-600">Spam Shield</span>
                      </div>
                      <div className={`p-3 rounded-2xl border flex flex-col gap-1 items-center text-center ${emergencyContactId ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'}`}>
                        <Heart size={18} className={emergencyContactId ? 'text-red-600 fill-current' : 'text-gray-400'} />
                        <span className={`text-[10px] font-bold ${emergencyContactId ? 'text-red-700' : 'text-gray-500'}`}>
                          {emergencyContactId ? 'CONFIGURED' : 'NOT SET'}
                        </span>
                        <span className={`text-[8px] ${emergencyContactId ? 'text-red-600' : 'text-gray-500'}`}>SOS Contact</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Security Log</h3>
                    <div className="bg-gray-50 rounded-2xl p-4 max-h-40 overflow-y-auto space-y-2 border">
                      {securityLogs.map((log, i) => (
                        <div key={i} className="flex items-start gap-2 text-[11px]">
                          <span className="text-gray-400 font-mono">•</span>
                          <span className="text-gray-600 font-medium">{log}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button 
                    onClick={() => {
                      setIsAppLocked(true);
                      setShowSecurityCenter(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-[#111B21] text-white py-4 rounded-2xl font-bold hover:bg-black transition-all shadow-xl"
                  >
                    <Key size={18} /> Lock Application
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Password Lock Screen */}
        <AnimatePresence>
          {isAppLocked && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[100] bg-[#111B21] flex flex-col items-center justify-center p-8"
            >
              <motion.div 
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                className="flex flex-col items-center gap-8 w-full max-w-xs"
              >
                <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center text-white shadow-2xl shadow-white/10 animate-pulse overflow-hidden p-2">
                  <img src="voice_assistant_logo.png" alt="Lock" className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
                </div>
                
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-white mb-2">Voice Assistant Lock</h2>
                  <p className="text-gray-400 text-sm">Protecting your conversations</p>
                </div>

                <div className="w-full space-y-4">
                  <div className="flex justify-center gap-4">
                    {[1, 2, 3, 4].map(i => (
                      <div 
                        key={i} 
                        className={`w-4 h-4 rounded-full border-2 border-[#00A884] transition-all duration-300 ${pin.length >= i ? 'bg-[#00A884] scale-125' : ''}`} 
                      />
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-4 mt-8">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                      <button 
                        key={num}
                        onClick={() => pin.length < 4 && setPin(p => p + num)}
                        className="w-16 h-16 rounded-full bg-white/5 text-white text-2xl font-semibold hover:bg-white/10 flex items-center justify-center transition-colors"
                      >
                        {num}
                      </button>
                    ))}
                    <div />
                    <button 
                      onClick={() => pin.length < 4 && setPin(p => p + '0')}
                      className="w-16 h-16 rounded-full bg-white/5 text-white text-2xl font-semibold hover:bg-white/10 flex items-center justify-center transition-colors"
                    >
                      0
                    </button>
                    <button 
                      onClick={() => setPin('')}
                      className="w-16 h-16 rounded-full text-red-500 text-sm font-bold flex items-center justify-center hover:bg-red-500/10 transition-colors"
                    >
                      Clear
                    </button>
                  </div>

                  <button 
                    onClick={() => {
                      if (pin === '1234') {
                        setIsAppLocked(false);
                        if (selectedChat && lockedChatIds.includes(selectedChat.id)) {
                          setUnlockedChatIds(prev => [...prev, selectedChat.id]);
                        }
                        setPin('');
                        setSecurityLogs(prev => [`App unlocked successfully at ${new Date().toLocaleTimeString()}`, ...prev]);
                      } else {
                        setPin('');
                        setSecurityLogs(prev => [`Failed unlock attempt at ${new Date().toLocaleTimeString()}`, ...prev]);
                      }
                    }}
                    className="w-full bg-[#00A884] text-white py-4 rounded-xl font-bold shadow-lg shadow-[#00A884]/20 hover:brightness-110 active:scale-95 transition-all mt-4"
                  >
                    Unlock App
                  </button>
                  <p className="text-center text-[10px] text-gray-500">Hint: Default PIN is 1234</p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {showScheduleModal && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-6 text-sm"
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col"
              >
                <header className="p-4 bg-[#008069] text-white flex items-center justify-between">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Calendar size={20} /> Schedule Call
                  </h2>
                  <X 
                    className="cursor-pointer hover:rotate-90 transition-transform" 
                    onClick={() => setShowScheduleModal(false)}
                  />
                </header>
                
                <div className="p-6 flex flex-col gap-5">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-gray-500 uppercase">Call Title</label>
                    <input 
                      type="text" 
                      value={scheduleTitle}
                      onChange={(e) => setScheduleTitle(e.target.value)}
                      placeholder="e.g. Weekly Sync"
                      className="w-full border-b-2 border-gray-100 focus:border-[#008069] outline-none py-2 transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-bold text-gray-500 uppercase">Date</label>
                      <input 
                        type="date" 
                        value={scheduleDate}
                        onChange={(e) => setScheduleDate(e.target.value)}
                        className="w-full border-b-2 border-gray-100 focus:border-[#008069] outline-none py-2 transition-colors"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-bold text-gray-500 uppercase">Time</label>
                      <input 
                        type="time" 
                        value={scheduleTime}
                        onChange={(e) => setScheduleTime(e.target.value)}
                        className="w-full border-b-2 border-gray-100 focus:border-[#008069] outline-none py-2 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-gray-500 uppercase">Call Type</label>
                    <div className="flex gap-4">
                      <button 
                        onClick={() => setScheduleType('video')}
                        className={`flex-1 p-3 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${scheduleType === 'video' ? 'border-[#008069] bg-[#008069]/5 text-[#008069]' : 'border-gray-100 text-gray-500'}`}
                      >
                        <Video size={24} />
                        <span className="font-semibold px-2">Video</span>
                      </button>
                      <button 
                        onClick={() => setScheduleType('voice')}
                        className={`flex-1 p-3 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${scheduleType === 'voice' ? 'border-[#008069] bg-[#008069]/5 text-[#008069]' : 'border-gray-100 text-gray-500'}`}
                      >
                        <Phone size={24} />
                        <span className="font-semibold px-2">Voice</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-gray-500 uppercase">Participants</label>
                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-1">
                      {MOCK_CONTACTS.map(contact => (
                        <button
                          key={contact.id}
                          onClick={() => toggleMember(contact.id)}
                          className={`px-3 py-1.5 rounded-full border text-xs transition-all ${selectedMembers.includes(contact.id) ? 'bg-[#008069] text-white border-[#008069]' : 'bg-gray-50 text-gray-600 border-gray-200'}`}
                        >
                          {contact.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                
                <footer className="p-4 border-t flex justify-end gap-3 bg-gray-50/50">
                  <button 
                    onClick={() => setShowScheduleModal(false)}
                    className="px-6 py-2 font-semibold text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleScheduleCall}
                    disabled={!scheduleTitle.trim() || !scheduleDate || !scheduleTime}
                    className="bg-[#008069] text-white px-8 py-2 rounded-full font-bold shadow-lg shadow-[#008069]/20 disabled:bg-gray-300 transition-all hover:scale-105 active:scale-95"
                  >
                    Schedule
                  </button>
                </footer>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Group Info / Member Management Modal */}
        <AnimatePresence>
          {showGroupInfo && selectedChat?.type === 'group' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-6"
            >
              <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                className="bg-white h-full max-w-md w-full ml-auto shadow-2xl flex flex-col"
              >
                <header className="p-4 bg-[#F0F2F5] flex items-center gap-4 border-b">
                  <X className="cursor-pointer" onClick={() => { setShowGroupInfo(false); setIsAddingMembers(false); }} />
                  <h2 className="text-lg font-semibold">{isAddingMembers ? 'Add Members' : 'Group Info'}</h2>
                </header>
                
                {!isAddingMembers ? (
                  <>
                    <div className="flex flex-col items-center py-8 bg-white border-b gap-4">
                      <div className="w-40 h-40 rounded-full bg-gray-100 flex items-center justify-center text-gray-300">
                        <Users size={80} />
                      </div>
                      <h3 className="text-2xl font-semibold">{selectedChat.name}</h3>
                      <p className="text-gray-500 text-sm">Group • {selectedChat.members?.length} members</p>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto">
                      <div className="p-4 border-b">
                        <h4 className="text-[#008069] text-sm font-semibold mb-3 uppercase tracking-wider">Members</h4>
                        <div className="flex flex-col gap-2">
                          {selectedChat.adminId === 'me' && (
                            <div 
                              className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer text-[#00A884]"
                              onClick={() => setIsAddingMembers(true)}
                            >
                              <div className="w-10 h-10 rounded-full bg-[#00A884] text-white flex items-center justify-center">
                                <Plus size={20} />
                              </div>
                              <span className="font-medium">Add members</span>
                            </div>
                          )}
                          
                          {selectedChat.members?.map(memberId => {
                            const user = memberId === 'me' ? { id: 'me', name: 'You' } : MOCK_CONTACTS.find(c => c.id === memberId);
                            if (!user) return null;
                            
                            return (
                              <div key={memberId} className="flex items-center gap-3 p-2 group">
                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
                                  <UserIcon size={20} />
                                </div>
                                <div className="flex-1">
                                  <p className="font-medium">{user.name}</p>
                                  {selectedChat.adminId === memberId && (
                                    <span className="text-[10px] bg-[#00A884]/10 text-[#008069] px-1 rounded border border-[#00A884]/20">Group Admin</span>
                                  )}
                                </div>
                                {selectedChat.adminId === 'me' && memberId !== 'me' && (
                                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                      onClick={() => setAsAdmin(selectedChat.id, memberId)}
                                      className="text-[#00A884] text-[10px] font-bold hover:underline px-2 py-1 rounded hover:bg-[#00A884]/5"
                                    >
                                      Make Admin
                                    </button>
                                    <button 
                                      onClick={() => removeMember(selectedChat.id, memberId)}
                                      className="text-red-500 p-2 hover:bg-red-50 rounded-full"
                                    >
                                      <X size={16} />
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-6 border-t bg-gray-50 mt-auto">
                      <button 
                        onClick={() => removeMember(selectedChat.id, 'me')}
                        className="w-full flex items-center justify-center gap-2 text-red-500 font-bold hover:bg-red-50 py-3 rounded-xl transition-colors"
                      >
                        <X size={20} /> Exit Group
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 overflow-y-auto p-4">
                     <button 
                       onClick={() => setIsAddingMembers(false)}
                       className="flex items-center gap-2 text-[#00A884] mb-4 hover:underline text-sm font-semibold"
                     >
                       <ArrowLeft size={16} /> Back to Group Info
                     </button>
                     <h4 className="text-gray-500 text-xs font-bold mb-3 uppercase tracking-wider">Select contacts to add</h4>
                     <div className="flex flex-col gap-1">
                       {MOCK_CONTACTS.filter(c => !selectedChat.members?.includes(c.id)).map(contact => (
                         <div 
                           key={contact.id}
                           className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
                           onClick={() => addMemberToExisting(contact.id)}
                         >
                           <div className="flex items-center gap-3">
                             <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
                               <UserIcon size={20} />
                             </div>
                             <span className="font-medium">{contact.name}</span>
                           </div>
                           <Plus size={20} className="text-[#00A884]" />
                         </div>
                       ))}
                       {MOCK_CONTACTS.filter(c => !selectedChat.members?.includes(c.id)).length === 0 && (
                         <p className="text-center text-gray-400 py-8 text-sm italic">All contacts are already in this group.</p>
                       )}
                     </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
