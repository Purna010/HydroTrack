import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { apartmentAPI, householdAPI, billingAPI, alertAPI } from '../services/api';
import { getApplicationAnswer } from '../utils/waterAssistantBot';

const AdminChatbot = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [apartments, setApartments] = useState([]);
  const [selectedApartmentId, setSelectedApartmentId] = useState(null);
  const [households, setHouseholds] = useState([]);
  const [bills, setBills] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [botTyping, setBotTyping] = useState(false);
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: `👋 Hello Admin ${user?.fullName || user?.username || ''}! I am your Community AI Assistant.\n\nAsk any question related to water billing, tariffs, leak alerts, or meter telemetry, or click any command below:`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, botTyping]);

  useEffect(() => {
    loadApartmentData();
  }, []);

  const loadApartmentData = async () => {
    try {
      setLoadingData(true);
      const aptRes = await apartmentAPI.getAll();
      const aptList = aptRes.data || [];
      setApartments(aptList);

      const currentAptId = user?.apartmentId || (aptList.length > 0 ? aptList[0].id : null);
      if (currentAptId) {
        setSelectedApartmentId(currentAptId);
        await refreshCommunityContext(currentAptId);
      }
    } catch (err) {
      console.error('Chatbot failed to load community context:', err);
    } finally {
      setLoadingData(false);
    }
  };

  const refreshCommunityContext = async (aptId) => {
    try {
      const [hhRes, billsRes, alertsRes] = await Promise.allSettled([
        householdAPI.getByApartment(aptId),
        billingAPI.getApartmentBills(aptId),
        alertAPI.getApartmentAlerts(aptId),
      ]);
      setHouseholds(hhRes.status === 'fulfilled' ? hhRes.value.data || [] : []);
      setBills(billsRes.status === 'fulfilled' ? billsRes.value.data || [] : []);
      setAlerts(alertsRes.status === 'fulfilled' ? alertsRes.value.data || [] : []);
    } catch (err) {
      console.error('Error refreshing community context:', err);
    }
  };

  const addMessage = (sender, text, extra = null) => {
    const newMsg = {
      id: Date.now() + Math.random(),
      sender,
      text,
      extra,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, newMsg]);
  };

  const handlePendingBills = async () => {
    addMessage('user', '📊 Pending Bills Summary');
    setBotTyping(true);

    try {
      const aptId = selectedApartmentId;
      const res = await billingAPI.getApartmentBills(aptId);
      const allBills = res.data || [];
      const pending = allBills.filter((b) => b.status !== 'PAID');
      const pendingVerify = allBills.filter((b) => b.status === 'PENDING_VERIFICATION');
      const totalPendingAmount = pending.reduce((acc, b) => acc + (b.totalAmount || 0), 0);

      setTimeout(() => {
        setBotTyping(false);
        if (pending.length === 0) {
          addMessage(
            'bot',
            `🎉 **All Clear!** There are currently **0 pending bills** for this community. All residents have settled their water charges.`
          );
        } else {
          let text = `📊 **Pending Bills Overview:**\n- **Total Outstanding Bills:** ${pending.length}\n- **Total Unpaid Dues:** ₹${totalPendingAmount.toLocaleString()}\n- **Awaiting Admin Verification:** ${pendingVerify.length}\n\n**Pending Flats Breakdown:**`;
          const flatLines = pending.slice(0, 8).map((b) => {
            const flatNo = b.household?.flatNumber || 'N/A';
            const resident = b.residentName || b.household?.residentName || 'Resident';
            const statusTag = b.status === 'PENDING_VERIFICATION' ? '⏳ PENDING VERIFY' : '🔴 UNPAID';
            return `• **Flat ${flatNo}** (${resident}): **₹${b.totalAmount || 0}** [${statusTag}] - Due: ${b.dueDate || 'Immediate'}`;
          });
          text += '\n' + flatLines.join('\n');
          if (pending.length > 8) {
            text += `\n*...and ${pending.length - 8} more flats with pending bills.*`;
          }
          addMessage('bot', text);
        }
      }, 400);
    } catch (e) {
      setBotTyping(false);
      addMessage('bot', '⚠️ Failed to fetch billing records. Please verify connection.');
    }
  };

  const handleInactiveResidents = async () => {
    addMessage('user', '👥 Inactive & Unassigned Residents');
    setBotTyping(true);

    try {
      const aptId = selectedApartmentId;
      const res = await householdAPI.getByApartment(aptId);
      const hhs = res.data || [];
      const inactive = hhs.filter(
        (h) => h.residentStatus === 'INACTIVE' || !h.residentName || h.residentStatus === 'UNASSIGNED'
      );
      const active = hhs.filter((h) => h.residentStatus === 'ACTIVE');

      setTimeout(() => {
        setBotTyping(false);
        let text = `👥 **Resident Occupancy Status:**\n- **Total Flats:** ${hhs.length}\n- **Active Residents:** ${active.length} 🟢\n- **Inactive / Vacant Flats:** ${inactive.length} 🔴\n\n`;

        if (inactive.length === 0) {
          text += '✅ All flats are currently occupied with active resident profiles!';
        } else {
          text += '**Inactive / Vacant Flats List:**\n';
          const lines = inactive.map((h) => {
            const st = h.residentStatus === 'INACTIVE' ? '🔴 Inactive Account' : '⚪ Vacant / Unassigned';
            const name = h.residentName ? `(${h.residentName})` : '';
            return `• **Flat ${h.flatNumber}** ${name} - ${st}`;
          });
          text += lines.join('\n');
        }
        addMessage('bot', text);
      }, 400);
    } catch (e) {
      setBotTyping(false);
      addMessage('bot', '⚠️ Failed to fetch household resident statuses.');
    }
  };

  const handleLeakAlerts = async () => {
    addMessage('user', '⚠️ Water Leak Alerts');
    setBotTyping(true);

    try {
      const aptId = selectedApartmentId;
      const res = await alertAPI.getApartmentAlerts(aptId);
      const alertList = res.data || [];
      const unresolved = alertList.filter((a) => a.status !== 'RESOLVED');

      setTimeout(() => {
        setBotTyping(false);
        if (unresolved.length === 0) {
          addMessage(
            'bot',
            '✅ **No Active Water Leaks!**\nAll household smart flow meters are reporting flow rates within standard normal variance. Continuous overnight flow sensors are clear.'
          );
        } else {
          let text = `⚠️ **Active Water Flow Alerts Detected (${unresolved.length}):**\n\n`;
          const lines = unresolved.slice(0, 5).map((a) => {
            const flat = a.household?.flatNumber ? `Flat ${a.household.flatNumber}` : 'Community Pipe';
            return `• **${flat}** [${a.severity || 'WARNING'}]: ${a.message || 'Abnormal continuous flow detected'}\n  *Status:* ${a.status} | *Reported:* ${a.createdAt?.split('T')[0] || 'Today'}`;
          });
          text += lines.join('\n\n');
          addMessage('bot', text);
        }
      }, 400);
    } catch (e) {
      setBotTyping(false);
      addMessage('bot', '⚠️ Failed to fetch water leak notifications.');
    }
  };

  const handleTopConsumers = async () => {
    addMessage('user', '📈 Top Water Consumers');
    setBotTyping(true);

    try {
      const aptId = selectedApartmentId;
      const res = await billingAPI.getApartmentBills(aptId);
      const allBills = res.data || [];
      const sorted = [...allBills].sort((a, b) => (b.totalConsumptionKl || 0) - (a.totalConsumptionKl || 0));
      const topFive = sorted.slice(0, 5);

      setTimeout(() => {
        setBotTyping(false);
        if (topFive.length === 0) {
          addMessage('bot', 'ℹ️ No consumption billing records generated yet for this cycle.');
        } else {
          let text = `📈 **Top Water Consumers (Current Cycle):**\n\n`;
          topFive.forEach((b, idx) => {
            const flat = b.household?.flatNumber || 'N/A';
            const resident = b.residentName || b.household?.residentName || 'Resident';
            const cons = b.totalConsumptionKl != null ? `${b.totalConsumptionKl} kL` : '0 kL';
            const tierWarning = (b.totalConsumptionKl || 0) > 10 ? ' (⚠️ Exceeds Base Slab quota)' : '';
            text += `${idx + 1}. **Flat ${flat}** - ${resident}: **${cons}** (₹${b.totalAmount || 0})${tierWarning}\n`;
          });
          text += '\n💡 *High consumers are billed at tiered conservation slabs to safeguard reserves.*';
          addMessage('bot', text);
        }
      }, 400);
    } catch (e) {
      setBotTyping(false);
      addMessage('bot', '⚠️ Failed to analyze consumption records.');
    }
  };

  const handleMeterHealth = async () => {
    addMessage('user', '⚡ Meter Health Check');
    setBotTyping(true);

    try {
      const aptId = selectedApartmentId;
      const res = await householdAPI.getByApartment(aptId);
      const hhs = res.data || [];
      const total = hhs.length;
      const withMeter = hhs.filter((h) => h.meterNumber);
      const activeMeters = hhs.filter((h) => h.meterNumber && h.meterStatus === 'ACTIVE');
      const faultyMeters = hhs.filter((h) => h.meterNumber && h.meterStatus !== 'ACTIVE');
      const unmetered = hhs.filter((h) => !h.meterNumber);

      setTimeout(() => {
        setBotTyping(false);
        const coveragePct = total > 0 ? Math.round((withMeter.length / total) * 100) : 0;
        let text = `⚡ **Water Meter Telemetry & Health Audit:**\n\n`;
        text += `- **Total Registered Flats:** ${total}\n`;
        text += `- **Active Digital Meters:** ${activeMeters.length} 🟢\n`;
        text += `- **Faulty / Inactive Meters:** ${faultyMeters.length} 🔴\n`;
        text += `- **Unmetered Flats:** ${unmetered.length} ⚪\n`;
        text += `- **Smart Metering Coverage:** ${coveragePct}%\n\n`;

        if (faultyMeters.length > 0) {
          text += `**Faulty Meters Requiring Inspection:**\n`;
          faultyMeters.forEach((h) => {
            text += `• Flat ${h.flatNumber} - Meter #${h.meterNumber} (${h.meterStatus})\n`;
          });
        } else if (unmetered.length > 0) {
          text += `**Unmetered Flats:** ${unmetered.map((h) => h.flatNumber).join(', ')}`;
        } else {
          text += `✅ All meters online and reporting telemetry successfully.`;
        }
        addMessage('bot', text);
      }, 400);
    } catch (e) {
      setBotTyping(false);
      addMessage('bot', '⚠️ Failed to check meter health telemetry.');
    }
  };

  const handleLookupFlat = (flatNo) => {
    const term = flatNo.trim().toLowerCase();
    const hh = households.find(
      (h) =>
        h.flatNumber.toLowerCase() === term ||
        h.flatNumber.toLowerCase().includes(term) ||
        (h.residentName && h.residentName.toLowerCase().includes(term))
    );

    if (!hh) {
      addMessage('bot', `🔍 Could not find any flat matching "${flatNo}". Please check flat number (e.g., SP-101).`);
      return;
    }

    const flatBill = bills.find((b) => b.household?.id === hh.id);
    let text = `🏠 **Flat Details: Flat ${hh.flatNumber}**\n\n`;
    text += `- **Resident Name:** ${hh.residentName || 'Unassigned / Vacant'}\n`;
    text += `- **Account Status:** ${hh.residentStatus === 'ACTIVE' ? '🟢 Active' : '🔴 Inactive'}\n`;
    if (hh.residentEmail) text += `- **Email:** ${hh.residentEmail}\n`;
    if (hh.residentUsername) text += `- **Username:** @${hh.residentUsername}\n`;
    text += `- **Occupancy:** ${hh.occupancyCount || 2} persons\n`;
    text += `- **Size:** ${hh.flatSizeSqft || 1200} Sq.Ft\n`;
    text += `- **Water Meter:** ${hh.meterNumber ? `#${hh.meterNumber} (${hh.meterStatus})` : 'No Meter Assigned'}\n`;
    if (flatBill) {
      text += `- **Current Bill:** ₹${flatBill.totalAmount || 0} (${flatBill.status}) - ${flatBill.totalConsumptionKl || 0} kL`;
    }
    addMessage('bot', text);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const query = inputText.trim();
    setInputText('');
    addMessage('user', query);
    setBotTyping(true);

    const q = query.toLowerCase();

    setTimeout(() => {
      setBotTyping(false);

      const flatMatch = q.match(/flat\s*([a-zA-Z0-9-]+)/i) || q.match(/(sp-\d+|sn-\d+|\b\d{3}\b)/i);
      if (flatMatch && households.some(h => h.flatNumber.toLowerCase() === flatMatch[1].toLowerCase())) {
        handleLookupFlat(flatMatch[1]);
        return;
      }

      if (q === 'pending bills' || q === 'unpaid bills') {
        handlePendingBills();
        return;
      }
      if (q === 'inactive residents' || q === 'vacant flats') {
        handleInactiveResidents();
        return;
      }
      if (q === 'leak alerts' || q === 'water leaks') {
        handleLeakAlerts();
        return;
      }
      if (q === 'top consumers' || q === 'high usage') {
        handleTopConsumers();
        return;
      }
      if (q === 'meter health') {
        handleMeterHealth();
        return;
      }

      const answer = getApplicationAnswer(query, {
        role: 'ADMIN',
        user,
        bills,
        households,
        alerts,
        apartments,
      });

      addMessage('bot', answer);
    }, 450);
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => {
            setIsOpen(true);
            setMinimized(false);
          }}
          className="fixed bottom-6 right-6 z-50 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white p-3.5 shadow-xl hover:shadow-2xl flex items-center gap-2.5 transition-all duration-200 active:scale-95 group border-2 border-white/20"
          title="Open Community Admin Water Assistant"
        >
          <div className="relative">
            <span className="text-xl">🤖</span>
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-white animate-pulse" />
          </div>
          <span className="text-xs font-black tracking-tight pr-1 hidden sm:inline">
            Admin AI Assistant
          </span>
        </button>
      )}

      {isOpen && (
        <div
          className={`fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[410px] bg-white rounded-3xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden transition-all duration-300 ease-out animate-fade-in ${
            minimized ? 'h-16' : 'h-[580px] max-h-[85vh]'
          }`}
        >
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 text-white flex items-center justify-between shadow-md shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-lg border border-white/30">
                🤖
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-black tracking-tight">WaterBot Admin Desk</h3>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <p className="text-[10px] text-blue-100 font-medium truncate max-w-[200px]">
                  {apartments.find((a) => a.id === selectedApartmentId)?.name || 'Community Admin'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setMinimized(!minimized)}
                className="w-7 h-7 rounded-xl hover:bg-white/20 text-white/90 flex items-center justify-center text-xs font-bold transition-colors"
                title={minimized ? 'Expand' : 'Minimize'}
              >
                {minimized ? '▢' : '—'}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-xl hover:bg-white/20 text-white/90 flex items-center justify-center text-xs font-bold transition-colors"
                title="Close"
              >
                ✕
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50/50 text-xs custom-scrollbar">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] p-3 rounded-2xl whitespace-pre-line shadow-sm leading-relaxed ${
                        m.sender === 'user'
                          ? 'bg-blue-600 text-white rounded-br-none font-medium'
                          : 'bg-white text-slate-800 rounded-bl-none border border-slate-100'
                      }`}
                    >
                      {m.text}
                    </div>
                    <span className="text-[9px] text-slate-400 mt-1 px-1">{m.timestamp}</span>
                  </div>
                ))}

                {botTyping && (
                  <div className="flex items-center gap-1.5 p-3 bg-white rounded-2xl rounded-bl-none border border-slate-100 max-w-[120px] text-slate-400 text-[11px] animate-pulse">
                    <span>Checking data</span>
                    <span className="animate-bounce">●</span>
                    <span className="animate-bounce delay-100">●</span>
                    <span className="animate-bounce delay-200">●</span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-2.5 bg-white border-t border-slate-100 shrink-0 space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 px-1">
                  ⚡ Commanded Queries:
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar pr-0.5">
                  <button
                    onClick={handlePendingBills}
                    className="px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold border border-blue-200 transition-all active:scale-95 flex items-center gap-1"
                  >
                    <span>📊</span>
                    <span>Pending Bills</span>
                  </button>
                  <button
                    onClick={handleInactiveResidents}
                    className="px-2.5 py-1 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-bold border border-purple-200 transition-all active:scale-95 flex items-center gap-1"
                  >
                    <span>👥</span>
                    <span>Inactive Residents</span>
                  </button>
                  <button
                    onClick={handleLeakAlerts}
                    className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold border border-rose-200 transition-all active:scale-95 flex items-center gap-1"
                  >
                    <span>⚠️</span>
                    <span>Leak Alerts</span>
                  </button>
                  <button
                    onClick={handleTopConsumers}
                    className="px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-[10px] font-bold border border-amber-200 transition-all active:scale-95 flex items-center gap-1"
                  >
                    <span>📈</span>
                    <span>Top Consumers</span>
                  </button>
                  <button
                    onClick={handleMeterHealth}
                    className="px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200 transition-all active:scale-95 flex items-center gap-1"
                  >
                    <span>⚡</span>
                    <span>Meter Health</span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-2.5 bg-white border-t border-slate-100 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Ask any platform question (e.g. tariffs, leaks, flat SP-101)..."
                  className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none transition-all"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="w-9 h-9 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center text-xs font-bold transition-all shadow-sm active:scale-95 shrink-0"
                >
                  ➔
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default AdminChatbot;
