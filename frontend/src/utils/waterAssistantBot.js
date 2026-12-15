const APPLICATION_KEYWORDS = [
  'water', 'bill', 'billing', 'invoice', 'pay', 'payment', 'razorpay', 'upi', 'card',
  'due', 'charge', 'amount', 'cost', 'due date', 'receipt', 'pdf', 'download',
  'slab', 'tariff', 'base slab', 'excess slab', 'rate', 'tier', 'pricing', 'fixed charge',
  'maintenance', 'consumption', 'usage', 'meter', 'reading', 'telemetry', 'kl', 'kiloliter',
  'liter', 'litres', 'liters', 'pulse', 'digital meter', 'smart meter', 'leak', 'leakage',
  'burst', 'flow', 'anomaly', 'alarm', 'alert', 'threshold', 'faucet', 'cistern', 'pipe',
  'drip', 'waste', 'save', 'saving', 'conservation', 'flat', 'household', 'apartment',
  'society', 'resident', 'tenant', 'occupant', 'sqft', 'occupancy', 'tanker', 'bulk',
  'purchase', 'supply', 'municipal', 'bwssb', 'overhead', 'sump', 'pump', 'pressure',
  'report', 'graph', 'chart', 'trend', 'analytics', 'admin', 'dashboard', 'login', 'register',
  'password', 'account', 'profile', 'notice', 'announcement', 'language', 'translate',
  'sp-', 'sn-', 'flat ', 'help', 'features', 'hydrotrack'
];

const GREETING_WORDS = ['hi', 'hello', 'hey', 'greetings', 'good morning', 'good afternoon', 'good evening'];

export const isApplicationQuery = (rawQuery) => {
  if (!rawQuery) return false;
  const q = rawQuery.toLowerCase().trim();
  
  if (GREETING_WORDS.some(g => q === g || q.startsWith(g + ' ') || q.endsWith(' ' + g))) {
    return true;
  }

  return APPLICATION_KEYWORDS.some(kw => q.includes(kw));
};

export const getApplicationAnswer = (rawQuery, context = {}) => {
  const q = rawQuery.toLowerCase().trim();
  const { role = 'RESIDENT', user = {}, bills = [], households = [], alerts = [] } = context;

  if (GREETING_WORDS.some(g => q === g || q.startsWith(g + ' ') || q.endsWith(' ' + g))) {
    return `👋 Hello! I am your HydroTrack Smart Water AI Assistant.\n\nI am configured specifically to answer questions about the **Smart Water Usage Monitoring and Automated Billing Platform**.\n\nYou can ask me questions such as:\n• "How is my bill calculated?"\n• "What is the difference between Base Slab and Excess Slab?"\n• "How do I download my PDF invoice?"\n• "How does leak detection work?"\n• "How do I pay with Razorpay or UPI?"\n• "How do smart meters track consumption in kL?"`;
  }

  if (!isApplicationQuery(rawQuery)) {
    return `⚠️ **Application Scope Notice**: I am specialized exclusively to assist with the **HydroTrack Smart Water Usage Monitoring and Automated Billing Management Platform**.\n\nI cannot answer queries outside the scope of this application.\n\nYou can ask me questions about:\n• 🧾 Water bills, due dates, and PDF invoice downloads\n• 📊 Tariff Plans (Base Slab & Excess Slab) and rate structures\n• 💧 Household water consumption trends & digital meters (kL)\n• ⚠️ Flow anomaly detection, burst alerts & water conservation\n• 💳 Online payments via Razorpay (UPI, Net Banking, Cards)\n• 🏢 Community flats, resident management & bulk tanker purchases`;
  }

  const flatMatch = q.match(/flat\s*([a-zA-Z0-9-]+)/i) || q.match(/(sp-\d+|sn-\d+|\b\d{3}\b)/i);
  if (flatMatch && households.length > 0) {
    const term = flatMatch[1].toLowerCase();
    const hh = households.find(
      h => h.flatNumber.toLowerCase() === term ||
           h.flatNumber.toLowerCase().includes(term) ||
           (h.residentName && h.residentName.toLowerCase().includes(term))
    );
    if (hh) {
      const flatBill = bills.find(b => b.household?.id === hh.id);
      let res = `🏠 **Flat Details: Flat ${hh.flatNumber}**\n\n`;
      res += `• **Resident:** ${hh.residentName || 'Vacant / Unassigned'}\n`;
      res += `• **Account Status:** ${hh.residentStatus === 'ACTIVE' ? '🟢 Active' : '🔴 Inactive'}\n`;
      if (hh.residentEmail) res += `• **Email:** ${hh.residentEmail}\n`;
      res += `• **Occupancy:** ${hh.occupancyCount || 2} persons\n`;
      res += `• **Floor Area:** ${hh.flatSizeSqft || 1200} Sq.Ft\n`;
      res += `• **Smart Meter:** ${hh.meterNumber ? `#${hh.meterNumber} (${hh.meterStatus})` : 'Unmetered'}\n`;
      if (flatBill) {
        res += `• **Current Bill:** ₹${flatBill.totalAmount || 0} [${flatBill.status}] for ${flatBill.totalConsumptionKl || 0} kL`;
      }
      return res;
    }
  }

  if (q.includes('how') && (q.includes('calculate') || q.includes('calculation') || q.includes('formula') || q.includes('charge') || q.includes('breakdown'))) {
    return `🧮 **How Water Charges Are Calculated in HydroTrack:**\n\nYour monthly bill consists of 4 transparent components:\n\n1. **Tariff Plan - Base Slab:**\n   Metered usage up to the base quota (e.g., first 15 kL) billed at economical baseline rate (e.g., ₹25 / kL).\n\n2. **Tariff Plan - Excess Slab:**\n   Any consumption above the quota billed at conservation rate (e.g., ₹45 / kL) to disincentivize water wastage.\n\n3. **Fixed Maintenance Charges:**\n   Fixed society operational cost (e.g., ₹150) allocated uniformly.\n\n4. **Shared Common Area / Bulk Tanker Allocation:**\n   Proportional distribution of community overhead tanker purchases and club/garden usage.\n\n👉 **Total Bill = Base Charges + Excess Charges + Fixed Fee + Shared Tanker Allocation.**`;
  }

  if (q.includes('pdf') || q.includes('download') || (q.includes('invoice') && (q.includes('get') || q.includes('print')))) {
    return `📄 **Downloading Your Branded PDF Invoice:**\n\n${
      role === 'ADMIN'
        ? '1. Navigate to **Billing** from the sidebar.\n2. Locate the resident row for the desired billing cycle.\n3. Click the **PDF Invoice** button.\n4. An official Apache PDFBox invoice opens with flat breakdown, tariff plans, and society seal.'
        : '1. Navigate to **My Bills** from the sidebar.\n2. In the **Invoices History** table, click **Download PDF Invoice**.\n3. Your personalized statement includes your flat number, resident name, consumption metrics, tariff breakdown, and payment confirmation status.'
    }`;
  }

  if (q.includes('slab') || q.includes('tariff') || q.includes('rate') || q.includes('tier') || q.includes('price') || q.includes('pricing')) {
    return `📊 **Tariff Plans (Base Slab vs Excess Slab):**\n\n• **Tariff Plan - Base Slab (0 - 15 kL):**\n  Designed for regular household domestic needs at an economical rate (e.g. ₹25/kL).\n\n• **Tariff Plan - Excess Slab (> 15 kL):**\n  Designed to prevent water depletion. Any consumption exceeding 15 kL in the billing cycle is charged at a tiered conservation rate (e.g. ₹45/kL).\n\n${
      role === 'ADMIN'
        ? '💡 **Admin Controls:** You can modify base rates, excess rates, and quota thresholds at any time under the **Tariffs** page in your sidebar.'
        : '💡 **Resident Tip:** Staying within the Base Slab helps conserve community water reserves and lowers your monthly utility bill.'
    }`;
  }

  if (q.includes('pay') || q.includes('razorpay') || q.includes('upi') || q.includes('card') || q.includes('net banking') || q.includes('settle')) {
    return `💳 **Online Payment via Razorpay:**\n\n1. Go to **My Bills** in the resident portal.\n2. Click the green **Pay Now with Razorpay** button on your unpaid invoice.\n3. Select your preferred payment method:\n   • **UPI** (Google Pay, PhonePe, Paytm, BHIM)\n   • **Debit / Credit Cards** (Visa, Mastercard, RuPay)\n   • **Net Banking** (All major Indian banks)\n4. Complete the transaction in the 256-bit encrypted Razorpay modal.\n5. Your invoice immediately updates with transaction ID and moves to **PAID** (or **PENDING_VERIFICATION** if manual admin sign-off is configured).`;
  }

  if (q.includes('pending_verification') || q.includes('verification') || q.includes('verify')) {
    return `⏳ **What is PENDING_VERIFICATION?**\n\nWhen a resident submits an online payment or bank transfer reference, the bill status transitions to **PENDING_VERIFICATION**.\n\n• The resident receipt is recorded with timestamp and reference ID.\n• The community administrator reviews the transaction on the **Billing Management** panel.\n• Once confirmed, the status changes to **PAID** and payment verification is complete.`;
  }

  if (q.includes('leak') || q.includes('leakage') || q.includes('burst') || q.includes('pipe') || q.includes('flow alert')) {
    const leakCount = alerts.filter(a => a.status === 'ACTIVE' || !a.resolved).length;
    return `⚠️ **Smart Leak & Flow Anomaly Detection:**\n\nHydroTrack monitors continuous water flow algorithms 24/7:\n• **Continuous Flow Alarm:** If a meter detects unceasing water flow for 3+ consecutive hours (typically toilet flapper or cistern leaks), an alert is raised.\n• **High Threshold Alarm:** Sudden flow spikes exceeding 95th percentile community baseline indicate burst pipes.\n\n${
      leakCount > 0
        ? `🚨 **Current Status:** There are currently **${leakCount} active leak alerts** recorded in the system. Check the **Leak Alerts** panel immediately.`
        : `✅ **Current Status:** All flow telemetry is normal. No active leaks detected.`
    }\n\n💡 **Action Steps:** Check toilet cisterns, washing machine inlets, and tap aerators; notify society maintenance immediately.`;
  }

  if (q.includes('tanker') || q.includes('bulk') || q.includes('purchase') || q.includes('vendor')) {
    return `🚛 **Bulk Tanker Purchases & Shared Allocation:**\n\nWhen municipal supply (BWSSB) is insufficient, the society procures private water tankers:\n• Admins log tanker volume (kL), vendor name, and total cost in the **Purchases** tab.\n• The system calculates cost-per-liter and automatically apportions shared tanker costs across flats during billing cycle generation.\n• Each flat's invoice clearly displays their proportional **Shared Bulk Water Allocation**.`;
  }

  if (q.includes('meter') || q.includes('reading') || q.includes('telemetry') || q.includes('pulse') || q.includes('kl') || q.includes('kiloliter')) {
    return `⚡ **Smart Meters & Telemetry Tracking:**\n\n• **Measurement Unit:** Water is measured in **kL (Kiloliters)**. 1 kL equals 1,000 Liters.\n• **Digital Telemetry:** Pulse/ultrasonic IoT meters record consumption and upload daily delta increments.\n• **Readings Management:** Admins can view individual meter health and upload batch readings via CSV in the **Readings** tab.\n• **Fault Detection:** Disconnected or stalled meters are flagged with **FAULTY** telemetry badges.`;
  }

  if (q.includes('language') || q.includes('translate') || q.includes('hindi') || q.includes('kannada') || q.includes('tamil') || q.includes('telugu')) {
    return `🌐 **Multi-Language Support (100+ Languages):**\n\nThe HydroTrack platform includes an integrated Google Translate switcher supporting 100+ languages:\n• Click the **🌐 Language** dropdown in the top navigation bar.\n• Search and select from over 100 languages including Hindi, Kannada, Tamil, Telugu, Marathi, Bengali, Spanish, French, Arabic, and more.\n• The entire dashboard and billing views translate automatically.`;
  }

  if (q.includes('household') || q.includes('flat') || q.includes('resident') || q.includes('occupant') || q.includes('add flat') || q.includes('vacant')) {
    return `🏢 **Flat & Resident Management:**\n\n• **Admin Enrollment:** To ensure society security, residents are provisioned by Community Administrators under the **Households** page.\n• **Flat Metadata:** Each unit tracks Flat Number, Resident Name, Email, Occupancy Count, Flat Area (Sq.Ft), and Digital Meter Serial.\n• **Active vs Inactive:** Vacant flats can be flagged as Inactive to suppress domestic minimum billing while maintaining meter integrity.`;
  }

  if (q.includes('announcement') || q.includes('notice') || q.includes('tank cleaning') || q.includes('schedule') || q.includes('maintenance')) {
    return `📢 **Society Notices & Maintenance Feed:**\n\nCommunity administrators publish operational notices such as:\n• Overhead water tank annual descaling and disinfection\n• Municipal BWSSB supply regularization schedules\n• Water conservation aerator retrofit drives\n\nResidents can check these real-time in the **Dashboard** and **Announcements** tabs.`;
  }

  if (q.includes('tip') || q.includes('conserve') || q.includes('save water') || q.includes('conservation')) {
    return `💧 **Water Conservation Guidelines for Apartments:**\n\n1. **Aerate Taps:** Installing tap aerators reduces flow rate by 40% without losing water pressure.\n2. **Inspect Dual Flushes:** Leaking toilet flappers waste up to 200 Liters daily unnoticed.\n3. **Full Laundry Loads:** Run washing machines and dishwashers only on full loads.\n4. **Monitor Daily Trends:** Regularly inspect your consumption curve on the resident dashboard to spot anomalous usage early.`;
  }

  if (q.includes('pending') || q.includes('due') || q.includes('unpaid') || q.includes('outstanding')) {
    const unpaidBills = bills.filter(b => b.status !== 'PAID');
    const totalDues = unpaidBills.reduce((acc, b) => acc + (b.totalAmount || 0), 0);
    return `📊 **Pending Bills Status:**\n\n• **Unpaid Invoices:** ${unpaidBills.length}\n• **Total Outstanding Dues:** ₹${totalDues.toLocaleString()}\n\n${
      unpaidBills.length > 0
        ? `Flats with outstanding dues can settle payments via Razorpay under the bills section.`
        : `🎉 All invoices are fully settled!`
    }`;
  }

  return `🤖 **HydroTrack Water Assistant:**\n\nI can help you with questions related to:\n• 🧾 **Billing & Tariffs:** Base Slab vs Excess Slab, formula, PDF invoice downloads\n• 💳 **Payments:** Settling dues with Razorpay, UPI QR, and status verification\n• 💧 **Consumption & Meters:** kL tracking, pulse meters, and usage history\n• ⚠️ **Leak Alerts:** 24/7 continuous flow alarms and resolving leak notifications\n• 🏢 **Society Governance:** Flats, occupancy, bulk tanker deliveries, and notices\n\nPlease enter your water management question!`;
};
