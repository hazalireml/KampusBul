import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

function Messages({ currentUser, onBack, initialConversation, onOpenProfile }) {
  // Konuşma listesi ve seçili sohbet bilgileri.
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);

  // Mesajlaşma alanının durum bilgileri.
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showChatOnMobile, setShowChatOnMobile] = useState(false);

  // Kullanıcıların ve ilanların ekranda gösterilecek bilgilerini getirir.
  const enrichConversations = async (messageRows) => {
    const userIds = [
      ...new Set(
        messageRows.flatMap((message) => [
          message.sender_id,
          message.receiver_id,
        ])
      ),
    ].filter((id) => id !== currentUser.id);

    const itemIds = [
      ...new Set(messageRows.map((message) => message.item_id)),
    ];

    // Profil ve ilan bilgilerini aynı anda getirir.
    const [profileResult, itemResult] = await Promise.all([
      userIds.length
        ? supabase
            .from('profiles')
            .select('id, full_name, avatar_url')
            .in('id', userIds)
        : Promise.resolve({ data: [], error: null }),

      itemIds.length
        ? supabase
            .from('items')
            .select('id, name')
            .in('id', itemIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (profileResult.error) throw profileResult.error;
    if (itemResult.error) throw itemResult.error;

    // Kullanıcı bilgilerine hızlı erişmek için Map oluşturur.
    const profileMap = new Map(
      (profileResult.data || []).map((profile) => [
        profile.id,
        profile,
      ])
    );

    // İlan bilgilerine hızlı erişmek için Map oluşturur.
    const itemMap = new Map(
      (itemResult.data || []).map((item) => [
        item.id,
        item.name,
      ])
    );

    return { profileMap, itemMap };
  };

  // Mesajları getirir ve konuşmaları oluşturur.
  const fetchConversations = useCallback(async () => {
    if (!currentUser) return;

    setLoading(true);
    setError('');

    try {
      // Kullanıcının gönderdiği ve aldığı mesajları getirir.
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(
          `sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`
        )
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Kullanıcının kendi listesinden gizlediği sohbetleri getirir.
      const { data: hiddenRows, error: hiddenError } = await supabase
        .from('hidden_conversations')
        .select('item_id, other_user_id')
        .eq('user_id', currentUser.id);

      if (hiddenError) throw hiddenError;

      // Gizlenmiş sohbetleri belirlemek için anahtar listesi oluşturur.
      const hiddenKeys = new Set(
        (hiddenRows || []).map(
          (row) => `${row.item_id}_${row.other_user_id}`
        )
      );

      // Gizlenmiş sohbetleri kullanıcının listesinden çıkarır.
      const rows = (data || []).filter((message) => {
        const otherUser =
          message.sender_id === currentUser.id
            ? message.receiver_id
            : message.sender_id;

        return !hiddenKeys.has(
          `${message.item_id}_${otherUser}`
        );
      });

      // Sohbetlerde gösterilecek profil ve ilan bilgilerini getirir.
      const { profileMap, itemMap } = await enrichConversations(rows);

      const grouped = new Map();

      // Mesajları ilan ve karşıdaki kullanıcıya göre gruplandırır.
      rows.forEach((message) => {
        const otherUser =
          message.sender_id === currentUser.id
            ? message.receiver_id
            : message.sender_id;

        const key = `${message.item_id}_${otherUser}`;

        // Aynı konuşma daha önce eklenmediyse oluşturur.
        if (!grouped.has(key)) {
          grouped.set(key, {
            key,
            itemId: message.item_id,
            otherUser,
            userName:
              profileMap.get(otherUser)?.full_name ||
              'KampüsBul kullanıcısı',
            avatarUrl:
              profileMap.get(otherUser)?.avatar_url || null,
            itemName: itemMap.get(message.item_id) || 'İlan',
            lastMessage: message.body,
            createdAt: message.created_at,
            unreadCount: 0,
          });
        }

        // Okunmamış mesajları yalnızca alıcı için sayar.
        if (
          message.receiver_id === currentUser.id &&
          !message.read_at
        ) {
          grouped.get(key).unreadCount += 1;
        }
      });

      setConversations(Array.from(grouped.values()));
    } catch (err) {
      console.error('Konuşmalar yüklenemedi:', err);
      setError('Konuşmalar yüklenemedi: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id]);

  // Seçilen konuşmanın mesajlarını getirir.
  const fetchMessages = async (conversation) => {
    setSelectedConversation(conversation);
    setShowChatOnMobile(true);
    setMessagesLoading(true);
    setError('');

    try {
      // Seçilen ilana ait mesajları getirir.
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('item_id', conversation.itemId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Aynı ilan için başka kişilerle yapılan konuşmaları ayırır.
      const conversationMessages = (data || []).filter(
        (message) =>
          (message.sender_id === currentUser.id &&
            message.receiver_id === conversation.otherUser) ||
          (message.sender_id === conversation.otherUser &&
            message.receiver_id === currentUser.id)
      );

      setMessages(conversationMessages);

      // Gelen ve henüz okunmamış mesajları belirler.
      const unreadIds = conversationMessages
        .filter(
          (message) =>
            message.receiver_id === currentUser.id &&
            !message.read_at
        )
        .map((message) => message.id);

      // Okunmamış mesajları okundu olarak işaretler.
      if (unreadIds.length > 0) {
        const readAt = new Date().toISOString();

        const { error: readError } = await supabase
          .from('messages')
          .update({ read_at: readAt })
          .in('id', unreadIds)
          .eq('receiver_id', currentUser.id);

        if (readError) throw readError;

        // Ekrandaki mesajların okundu bilgisini anında günceller.
        setMessages((previous) =>
          previous.map((message) =>
            unreadIds.includes(message.id)
              ? { ...message, read_at: readAt }
              : message
          )
        );

        // Okunmamış mesaj sayılarını yeniler.
        await fetchConversations();
      }
    } catch (err) {
      console.error('Mesajlar yüklenemedi:', err);
      setError('Mesajlar yüklenemedi: ' + err.message);
    } finally {
      setMessagesLoading(false);
    }
  };

  // Sohbeti yalnızca mevcut kullanıcının listesinden gizler.
  // Karşı tarafın mesajları silinmez.
  const hideConversation = async () => {
    if (!selectedConversation) return;

    const confirmed = window.confirm(
      'Bu sohbeti kendi mesaj listenden silmek istiyor musun? Karşı tarafın sohbeti etkilenmez.'
    );

    if (!confirmed) return;

    setError('');

    try {
      // Sohbeti kullanıcının gizli sohbetler tablosuna ekler.
      const { error: hideError } = await supabase
        .from('hidden_conversations')
        .upsert(
          {
            user_id: currentUser.id,
            item_id: selectedConversation.itemId,
            other_user_id: selectedConversation.otherUser,
          },
          {
            onConflict: 'user_id,item_id,other_user_id',
          }
        );

      if (hideError) throw hideError;

      // Silinen sohbetin seçimini ve mesajlarını temizler.
      setSelectedConversation(null);
      setMessages([]);
      setShowChatOnMobile(false);

      // Konuşma listesini yeniden yükler.
      await fetchConversations();
    } catch (err) {
      console.error('Sohbet gizlenemedi:', err);
      setError('Sohbet silinemedi: ' + err.message);
    }
  };

  // Yeni mesajı Supabase'e kaydeder.
  const sendMessage = async (event) => {
    event.preventDefault();

    const body = newMessage.trim();

    if (!body || !selectedConversation || sending) return;

    setSending(true);
    setError('');

    try {
      // Kullanıcı gizlediği bir sohbete yeniden yazıyorsa sohbeti geri açar.
      const { error: unhideError } = await supabase
        .from('hidden_conversations')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('item_id', selectedConversation.itemId)
        .eq('other_user_id', selectedConversation.otherUser);

      if (unhideError) throw unhideError;

      // Yeni mesajı veritabanına kaydeder.
      const { data, error } = await supabase
        .from('messages')
        .insert({
          item_id: selectedConversation.itemId,
          sender_id: currentUser.id,
          receiver_id: selectedConversation.otherUser,
          body,
        })
        .select()
        .single();

      if (error) throw error;

      // Gönderilen mesajı ekranda gösterir.
      setMessages((previous) => [...previous, data]);
      setNewMessage('');

      // Konuşma listesini günceller.
      await fetchConversations();
    } catch (err) {
      console.error('Mesaj gönderilemedi:', err);
      setError('Mesaj gönderilemedi: ' + err.message);
    } finally {
      setSending(false);
    }
  };

  // İlk yüklemede konuşmaları getirir.
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // İlan kartından gelindiyse ilgili sohbeti otomatik açar.
  useEffect(() => {
    if (!initialConversation || !currentUser) return;

    const openInitialConversation = async () => {
      const conversation = {
        ...initialConversation,
        userName: 'KampüsBul kullanıcısı',
        itemName: initialConversation.itemName || 'İlan',
        unreadCount: 0,
      };

      try {
        // Karşıdaki kullanıcının profil bilgisini getirir.
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', conversation.otherUser)
          .maybeSingle();

        if (profile?.full_name) {
          conversation.userName = profile.full_name;
        }

        // İlanın adını getirir.
        const { data: item } = await supabase
          .from('items')
          .select('name')
          .eq('id', conversation.itemId)
          .maybeSingle();

        if (item?.name) {
          conversation.itemName = item.name;
        }
      } catch (err) {
        console.error('Sohbet bilgileri alınamadı:', err);
      }

      // İlgili konuşmayı açar.
      await fetchMessages(conversation);
    };

    openInitialConversation();
  }, [initialConversation?.key, currentUser?.id]);

  // Yeni mesaj geldiğinde sohbeti ve konuşma listesini günceller.
  useEffect(() => {
    if (!currentUser) return;

    const channel = supabase
      .channel(`user-messages-${currentUser.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${currentUser.id}`,
        },
        async (payload) => {
          const incoming = payload.new;

          // Yeni mesaj geldiyse gizlenmiş sohbeti yeniden görünür yapar.
          await supabase
            .from('hidden_conversations')
            .delete()
            .eq('user_id', currentUser.id)
            .eq('item_id', incoming.item_id)
            .eq('other_user_id', incoming.sender_id);

          // Mesaj açık olan konuşmaya geldiyse ekrana ekler.
          if (
            selectedConversation &&
            incoming.item_id === selectedConversation.itemId &&
            incoming.sender_id === selectedConversation.otherUser
          ) {
            setMessages((previous) => {
              // Aynı mesajın iki kez eklenmesini önler.
              if (
                previous.some(
                  (message) => message.id === incoming.id
                )
              ) {
                return previous;
              }

              return [...previous, incoming];
            });
          }

          // Konuşma listesini yeniler.
          await fetchConversations();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `sender_id=eq.${currentUser.id}`,
        },
        (payload) => {
          const updatedMessage = payload.new;

          // Gönderilen mesajın okundu bilgisini günceller.
          setMessages((previous) =>
            previous.map((message) =>
              message.id === updatedMessage.id
                ? {
                    ...message,
                    read_at: updatedMessage.read_at,
                  }
                : message
            )
          );
        }
      )
      .subscribe();

    // Bileşen kapandığında gerçek zamanlı bağlantıyı temizler.
    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    currentUser?.id,
    selectedConversation?.key,
    fetchConversations,
  ]);

  // Tüm konuşmalardaki okunmamış mesaj sayısını hesaplar.
  const totalUnread = conversations.reduce(
    (total, conversation) => total + conversation.unreadCount,
    0
  );

  
  return (
    <div className="messages-page">
      <header className="messages-topbar">
        <a href="#" className="messages-brand" onClick={(e) => { e.preventDefault(); onBack(); }}>
          Kampüs<span>Bul</span>
        </a>
      </header>

      <main className="messages-content">
        <div className="messages-heading">
          <div>
            <h1>Mesajlarım</h1>
            <p>KampüsBul üzerinden yaptığın konuşmalar.</p>
          </div>
          {totalUnread > 0 && (
            <span className="messages-unread-total">{totalUnread} okunmamış mesaj</span>
          )}
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="messages-layout">
          <aside className="messages-list-panel">
            <div className="messages-panel-header">Konuşmalar</div>
            <div className="messages-list">
              {loading ? (
                <p className="messages-empty">Konuşmalar yükleniyor...</p>
              ) : conversations.length === 0 ? (
                <p className="messages-empty">Henüz bir konuşman yok.</p>
              ) : (
                conversations.map((conversation) => (
                  <button
                    key={conversation.key}
                    type="button"
                    className={`message-conversation ${selectedConversation?.key === conversation.key ? 'selected' : ''}`}
                    onClick={() => fetchMessages(conversation)}
                  >
                    <div className="message-conversation-top">
                      <div className="message-user">
                        {conversation.avatarUrl ? (
                          <img src={conversation.avatarUrl} alt="" className="message-avatar" />
                        ) : (
                          <span className="message-avatar message-avatar-placeholder">
                            {conversation.userName?.charAt(0)?.toUpperCase() || "K"}
                          </span>
                        )}
                        <strong>{conversation.userName}</strong>
                      </div>
                      {conversation.unreadCount > 0 && (
                        <span className="notification-count">{conversation.unreadCount}</span>
                      )}
                    </div>
                    <span className="message-item-name">{conversation.itemName}</span>
                    <span className="message-last-text">{conversation.lastMessage}</span>
                  </button>
                ))
              )}
            </div>
          </aside>

          {selectedConversation && (
            <section className="messages-chat-panel">
              <div className="messages-chat-header">
                
<button
  type="button"
  className="messages-profile-button"
  onClick={() => onOpenProfile?.(selectedConversation.otherUser)}
>
  {selectedConversation.avatarUrl ? (
    <img src={selectedConversation.avatarUrl} alt="" className="message-avatar" />
  ) : (
    <span className="message-avatar message-avatar-placeholder">
      {selectedConversation.userName?.charAt(0)?.toUpperCase() || "K"}
    </span>
  )}
  <div>
    <strong>{selectedConversation.userName}</strong>
    <span>İlan: {selectedConversation.itemName}</span>
    <small>Profili görüntüle</small>
  </div>
  
</button>
<button
  className="messages-hide-button"
  type="button"
  onClick={hideConversation}
>
  Sohbeti sil
</button>
</div>
              <div className="messages-chat-body">
                {messagesLoading ? (
                  <p className="messages-empty">Mesajlar yükleniyor...</p>
                ) : messages.length === 0 ? (
                  <div className="messages-empty-state">
                    <i className="bi bi-chat-dots"></i>
                    <p>Henüz mesaj yok.</p>
                    <span>İlk mesajı göndererek konuşmayı başlatabilirsin.</span>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isMine = message.sender_id === currentUser.id;
                    return (
                      <div
                        key={message.id}
                        className={`message-row ${isMine ? 'message-row-mine' : ''}`}
                      >
                        <div className={`message-bubble ${isMine ? 'message-bubble-mine' : 'message-bubble-incoming'}`}>
                          <div className="message-bubble-text">{message.body}</div>
                          <div className="message-time">
                            {new Date(message.created_at).toLocaleTimeString('tr-TR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                            {isMine && (
                              <span>{message.read_at ? ' · Okundu' : ' · Gönderildi'}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form className="messages-compose" onSubmit={sendMessage}>
                <input
                  className="form-control"
                  placeholder="Mesajını yaz..."
                  value={newMessage}
                  maxLength={2000}
                  onChange={(event) => setNewMessage(event.target.value)}
                  aria-label="Mesajını yaz"
                />
                <button className="btn btn-primary" type="submit" disabled={!newMessage.trim() || sending}>
                  {sending ? 'Gönderiliyor...' : 'Gönder'}
                </button>
              </form>
            </section>
          )}
        </div>
      </main>
    </div>
  );

}

export default Messages;