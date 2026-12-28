import type { Locale, NavSection } from '../types/cams';

export interface Translations {
  brandTitle: string;
  brandSubtitle: string;
  nav: Record<NavSection, string>;
  common: {
    online: string;
    offline: string;
    switchToOffline: string;
    reconnectCloud: string;
    employees: string;
    scaleLabel: string;
    baselineNote: string;
    zeroPiiMedia: string;
    exportJson: string;
    clearFilter: string;
    loading: string;
    retry: string;
    checkInCta: string;
  };
  overview: {
    kicker: string;
    headline: string;
    subhead: string;
    kpiHeadcount: string;
    kpiAttendance: string;
    kpiZeroPii: string;
    kpiMeshQueue: string;
    zeroPiiSub: string;
    meshClean: string;
    meshPending: string;
    archTitle: string;
    archSubtitle: string;
    layers: Array<{
      num: string;
      title: string;
      desc: string;
      spec: string;
    }>;
    deptTableTitle: string;
    deptCol: string;
    zoneCol: string;
    headcountCol: string;
    presentCol: string;
    onTimeCol: string;
    meshCol: string;
    exceptionsCol: string;
  };
  checkin: {
    title: string;
    subtitle: string;
    deviceLabel: string;
    methodLabel: string;
    faydaLabel: string;
    passportLabel: string;
    faydaPlaceholder: string;
    passportPlaceholder: string;
    badgeLabel: string;
    actionLabel: string;
    checkInAction: string;
    checkOutAction: string;
    nodeLabel: string;
    verifyButton: string;
    verifying: string;
    zeroNotice: string;
    receiptTitle: string;
    rawCaptured: string;
    rawStored: string;
    vectorDigest: string;
    signatureLabel: string;
    destinationLabel: string;
    queuedDest: string;
    cloudDest: string;
  };
  mesh: {
    title: string;
    subtitle: string;
    topologyTitle: string;
    transportLabel: string;
    relayHopBtn: string;
    injectConflictBtn: string;
    flushSyncBtn: string;
    resolvePolicyLabel: string;
    resolveBtn: string;
    vaultTitle: string;
    vaultSubtitle: string;
    inspectCipher: string;
    inspectDecoded: string;
    emptyVault: string;
  };
  security: {
    title: string;
    subtitle: string;
    verifyChainBtn: string;
    tamperBtn: string;
    restoreBtn: string;
    chainValid: string;
    chainBroken: string;
    ledgerTitle: string;
    nodesTitle: string;
    colBlock: string;
    colEvent: string;
    colNode: string;
    colCompliance: string;
    colHash: string;
  };
  ai: {
    title: string;
    subtitle: string;
    triageBtn: string;
    reconcileBtn: string;
    summaryBtn: string;
    exceptionsTitle: string;
    triageOutputTitle: string;
    reconcileOutputTitle: string;
    summaryOutputTitle: string;
    noOutputYet: string;
    copyReport: string;
    copied: string;
  };
  pricing: {
    title: string;
    subtitle: string;
    billingLabel: string;
    monthly: string;
    annual: string;
    annualSave: string;
    currencyLabel: string;
    seatsLabel: string;
    monthlyTotal: string;
    annualTotal: string;
    capexSaved: string;
    terminalsAvoided: string;
    matrixTitle: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    brandTitle: 'GIRMAIC CAMS',
    brandSubtitle: 'Ethiopian Airlines Group · Zero-Trust Monitoring MVP',
    nav: {
      overview: 'Overview',
      checkin: 'Check-In Flow',
      mesh: 'Mesh Sync Queue',
      security: 'Security & Audit',
      ai: 'AI Triage',
      pricing: 'SaaS Estimator',
    },
    common: {
      online: 'Cloud Connected',
      offline: 'Offline Mesh Mode',
      switchToOffline: 'Simulate Offline',
      reconnectCloud: 'Reconnect & Sync',
      employees: 'employees',
      scaleLabel: 'Workforce Capacity Model',
      baselineNote: 'Baseline: 863 staff · Scalable to 5,000',
      zeroPiiMedia: '0 bytes raw media',
      exportJson: 'Export JSON',
      clearFilter: 'Reset Filters',
      loading: 'Processing...',
      retry: 'Retry Request',
      checkInCta: 'Employee Check-In',
    },
    overview: {
      kicker: 'Ethiopian Airlines Group · Addis Ababa Bole Hub',
      headline: 'Zero-hardware workforce monitoring built on Zero-PII cryptography',
      subhead:
        'Deploy on existing smartphones and tablets across terminals, hangars, and apron gates with offline peer-to-peer mesh continuity and Gemini AI shift reconciliation.',
      kpiHeadcount: 'Modeled Headcount',
      kpiAttendance: 'Verified Attendance',
      kpiZeroPii: 'Raw Biometric Media Stored',
      kpiMeshQueue: 'Encrypted Mesh Queue',
      zeroPiiSub: 'AES-256 vector hashes only',
      meshClean: 'All nodes reconciled',
      meshPending: 'Pending BLE / Wi-Fi Direct relay',
      archTitle: 'Four-Layer Zero-Trust Architecture',
      archSubtitle: 'Operable on commodity Android/iOS phones and tablets without dedicated biometric scanners.',
      layers: [
        {
          num: '01',
          title: 'Edge Capture Layer',
          desc: 'Commodity smartphone and tablet camera liveness with Fayda Digital ID or ICAO Passport input.',
          spec: 'Zero new hardware CapEx',
        },
        {
          num: '02',
          title: 'Zero-PII Identity Layer',
          desc: 'Transient biometric embeddings are hashed into salted AES-256 vectors; raw images are purged immediately in memory.',
          spec: 'Proc. 1321/2024 aligned',
        },
        {
          num: '03',
          title: 'Local Vault & P2P Mesh',
          desc: 'AES-256-GCM encrypted SQLite-equivalent queue relaying over BLE and Wi-Fi Direct during network outages.',
          spec: 'Offline vector clocks',
        },
        {
          num: '04',
          title: 'Immutable Audit & AI Layer',
          desc: 'Node-signed SHA-256 hash-chained logs paired with Gemini AI shift reconciliation and exception triage.',
          spec: 'ISO 27001 A.12.4',
        },
      ],
      deptTableTitle: 'Division Staffing & Sync Readiness',
      deptCol: 'Department',
      zoneCol: 'Hub Zone',
      headcountCol: 'Headcount',
      presentCol: 'Present',
      onTimeCol: 'On-Time',
      meshCol: 'Mesh Pending',
      exceptionsCol: 'Exceptions',
    },
    checkin: {
      title: 'Commodity Device Check-In Flow',
      subtitle: 'Verify identity via Fayda Digital ID or ICAO Passport on existing hub phones and tablets.',
      deviceLabel: 'Existing hub hardware · Zero raw media retained',
      methodLabel: 'Identity Document Workflow',
      faydaLabel: 'Fayda Digital ID (FAN / FIN)',
      passportLabel: 'ICAO Passport (MRZ)',
      faydaPlaceholder: 'Enter 12 or 16-digit Fayda FAN (demo value)',
      passportPlaceholder: 'Enter Passport No. e.g. EP4829104',
      badgeLabel: 'Employee Pseudonymous Badge',
      actionLabel: 'Attendance Event',
      checkInAction: 'Check In',
      checkOutAction: 'Check Out',
      nodeLabel: 'Assigned Relay Node',
      verifyButton: 'Verify & Commit Zero-PII Event',
      verifying: 'Hashing & Signing...',
      zeroNotice:
        'Only a salted AES-256 vector hash and SHA-256 document digest are written to the encrypted vault. Raw capture buffers are wiped in memory.',
      receiptTitle: 'Cryptographic Check-In Receipt',
      rawCaptured: 'Transient Buffer Captured',
      rawStored: 'Raw Media Persisted',
      vectorDigest: 'AES-256 Vector Hash',
      signatureLabel: 'Node Attestation Signature',
      destinationLabel: 'Storage Destination',
      queuedDest: 'Local Encrypted Vault (Awaiting Mesh Sync)',
      cloudDest: 'Committed to SHA-256 Audit Chain',
    },
    mesh: {
      title: 'Offline-First P2P Mesh Sync & Local Vault',
      subtitle: 'Simulate BLE and Wi-Fi Direct packet relay, conflict injection, and deterministic reconciliation.',
      topologyTitle: 'Bole Hub Relay Topology',
      transportLabel: 'Relay Transport',
      relayHopBtn: 'Propagate Mesh Hop',
      injectConflictBtn: 'Inject Duplicate Conflict',
      flushSyncBtn: 'Sync Queue to Ledger',
      resolvePolicyLabel: 'Conflict Policy',
      resolveBtn: 'Resolve Conflicts',
      vaultTitle: 'Local Encrypted Vault (SQLite AES-256-GCM Equivalent)',
      vaultSubtitle: 'Sealed ciphertext envelopes persisted locally; raw biometric media strictly absent.',
      inspectCipher: 'Ciphertext Envelope',
      inspectDecoded: 'Zero-PII Metadata',
      emptyVault: 'No check-in packets in the local vault yet. Run an Employee Check-In to inspect real AES-256-GCM encryption.',
    },
    security: {
      title: 'Zero-Trust Security & Immutable Audit Ledger',
      subtitle: 'SHA-256 hash-chained records signed by node keys aligned with ISO 27001 and Ethiopia Proclamation 1321/2024.',
      verifyChainBtn: 'Verify Hash Chain',
      tamperBtn: 'Simulate Tampering',
      restoreBtn: 'Restore Verified Chain',
      chainValid: 'Chain Integrity Verified',
      chainBroken: 'Integrity Break Detected',
      ledgerTitle: 'Immutable Audit Blocks',
      nodesTitle: 'Attested Edge & Relay Node Registry',
      colBlock: 'Block',
      colEvent: 'Event & Summary',
      colNode: 'Node & Sig',
      colCompliance: 'Compliance Ref',
      colHash: 'SHA-256 Digest',
    },
    ai: {
      title: 'Gemini AI Shift Reconciliation & Triage',
      subtitle: 'Server-side AI analysis of attendance exceptions, offline sync drift, and bilingual executive briefings.',
      triageBtn: 'Triage Exceptions',
      reconcileBtn: 'Reconcile Shifts',
      summaryBtn: 'Generate Executive Summary',
      exceptionsTitle: 'Active Attendance Exceptions',
      triageOutputTitle: 'AI Exception Triage',
      reconcileOutputTitle: 'AI Shift Reconciliation',
      summaryOutputTitle: 'Executive Operations Briefing',
      noOutputYet: 'Run an AI analysis above to generate structured findings from the live workforce state.',
      copyReport: 'Copy Report',
      copied: 'Copied',
    },
    pricing: {
      title: 'SaaS Per-Seat Pricing & Zero-Hardware Estimator',
      subtitle: 'Compare operational SaaS licensing from 863 baseline employees up to 5,000 against legacy biometric hardware CapEx.',
      billingLabel: 'Billing Cadence',
      monthly: 'Monthly',
      annual: 'Annual (-15%)',
      annualSave: '15% annual savings applied',
      currencyLabel: 'Currency',
      seatsLabel: 'Active Employee Seats',
      monthlyTotal: 'Effective Monthly Cost',
      annualTotal: 'Annual Subscription',
      capexSaved: 'Avoided Hardware CapEx',
      terminalsAvoided: 'biometric scanners replaced by existing phones',
      matrixTitle: 'Tier Specification Comparison',
    },
  },
  am: {
    brandTitle: 'GIRMAIC CAMS',
    brandSubtitle: 'የኢትዮጵያ አየር መንገድ ግሩፕ · ዜሮ-ትረስት ክትትል',
    nav: {
      overview: 'አጠቃላይ እይታ',
      checkin: 'የመግቢያ ምዝገባ',
      mesh: 'የኦፍላይን ኔትወርክ',
      security: 'ደህንነት እና ኦዲት',
      ai: 'AI ትንታኔ',
      pricing: 'የዋጋ ግምት',
    },
    common: {
      online: 'ክላውድ ተገናኝቷል',
      offline: 'ኦፍላይን ሜሽ ሁኔታ',
      switchToOffline: 'ኦፍላይን ሞክር',
      reconnectCloud: 'እንደገና አገናኝ እና አመሳስል',
      employees: 'ሰራተኞች',
      scaleLabel: 'የሰራተኛ አቅም መለኪያ',
      baselineNote: 'መነሻ: 863 ሰራተኞች · እስከ 5,000 ያድጋል',
      zeroPiiMedia: '0 ባይት ጥሬ ሚዲያ',
      exportJson: 'JSON አውጣ',
      clearFilter: 'ማጣሪያ አጽዳ',
      loading: 'በማስኬድ ላይ...',
      retry: 'እንደገና ሞክር',
      checkInCta: 'ሰራተኛ መዝግብ',
    },
    overview: {
      kicker: 'የኢትዮጵያ አየር መንገድ ግሩፕ · አዲስ አበባ ቦሌ ማዕከል',
      headline: 'ያለተጨማሪ ሃርድዌር የሚሰራ ዜሮ-PII ዲጂታል የሰራተኞች ክትትል',
      subhead:
        'በነባር ስማርትፎኖች እና ታብሌቶች ላይ በተርሚናሎች፣ ሃንጋሮች እና አፕሮን በሮች ላይ ከኦፍላይን P2P ማመሳሰል እና Gemini AI ጋር ይስራል።',
      kpiHeadcount: 'የተመሰለ የሰራተኛ ብዛት',
      kpiAttendance: 'የተረጋገጠ መገኘት',
      kpiZeroPii: 'የተቀመጠ ጥሬ ባዮሜትሪክ ሚዲያ',
      kpiMeshQueue: 'የተመሰጠረ ሜሽ ወረፋ',
      zeroPiiSub: 'AES-256 ቬክተር ሃሽ ብቻ',
      meshClean: 'ሁሉም ኖዶች ተመሳስለዋል',
      meshPending: 'በBLE / Wi-Fi Direct ወረፋ ላይ',
      archTitle: 'ባለ 4 ንብርብር ዜሮ-ትረስት አርክቴክቸር',
      archSubtitle: 'ያለተጨማሪ የጣት አሻራ ወይም የፊት መቃኛ ማሽኖች በነባር ስልኮች እና ታብሌቶች ላይ ይሰራል።',
      layers: [
        {
          num: '01',
          title: 'የመረጃ መሰብሰቢያ ንብርብር',
          desc: 'በነባር ስልክ እና ታብሌት ካሜራ የፋይዳ ዲጂታል መታወቂያ ወይም ፓስፖርት ማረጋገጫ።',
          spec: 'ዜሮ ተጨማሪ ሃርድዌር ወጪ',
        },
        {
          num: '02',
          title: 'ዜሮ-PII ማንነት ንብርብር',
          desc: 'ጊዜያዊ ባዮሜትሪክ መለኪያዎች ወደ AES-256 ሃሽ ይቀየራሉ፤ ጥሬ ምስሎች ወዲያውኑ ከሚሞሪ ይሰረዛሉ።',
          spec: 'አዋጅ 1321/2024 ጋር የተጣጣመ',
        },
        {
          num: '03',
          title: 'የተመሰጠረ ቮልት እና P2P ሜሽ',
          desc: 'በAES-256-GCM የተመሰጠረ ኦፍላይን ማከማቻ፣ ኔትወርክ ሲቋረጥ በBLE እና Wi-Fi Direct ያስተላልፋል።',
          spec: 'የኦፍላይን ቬክተር ሰዓቶች',
        },
        {
          num: '04',
          title: 'የማይቀየር ኦዲት እና AI',
          desc: 'በኖድ ቁልፍ የተፈረመ SHA-256 መዝገብ ከGemini AI የሺፍት ማስታረቅ ጋር።',
          spec: 'ISO 27001 A.12.4',
        },
      ],
      deptTableTitle: 'የስራ ክፍሎች ስርጭት እና የማመሳሰል ሁኔታ',
      deptCol: 'የስራ ክፍል',
      zoneCol: 'ማዕከል ዞን',
      headcountCol: 'ሰራተኞች',
      presentCol: 'የተገኙ',
      onTimeCol: 'በሰዓቱ',
      meshCol: 'በወረፋ ላይ',
      exceptionsCol: 'ልዩነቶች',
    },
    checkin: {
      title: 'የነባር መሳሪያ መግቢያ ምዝገባ',
      subtitle: 'በነባር ስልኮችና ታብሌቶች በፋይዳ ዲጂታል መታወቂያ ወይም ፓስፖርት ማንነትን ያረጋግጡ።',
      deviceLabel: 'ነባር የማዕከል መሳሪያ · 0 ጥሬ ሚዲያ ይቀመጣል',
      methodLabel: 'የማንነት ማረጋገጫ ዘዴ',
      faydaLabel: 'ፋይዳ ዲጂታል መታወቂያ (FAN / FIN)',
      passportLabel: 'ICAO ፓስፖርት (MRZ)',
      faydaPlaceholder: '12 ወይም 16 አሃዝ ፋይዳ FAN ያስገቡ (ሙከራ)',
      passportPlaceholder: 'የፓስፖርት ቁጥር ያስገቡ ምሳሌ EP4829104',
      badgeLabel: 'የሰራተኛ ሚስጥራዊ ባጅ ቁጥር',
      actionLabel: 'የመገኘት አይነት',
      checkInAction: 'መግቢያ',
      checkOutAction: 'መውጫ',
      nodeLabel: 'የተመደበ ሪሌይ ኖድ',
      verifyButton: 'አረጋግጥ እና ዜሮ-PII መዝግብ',
      verifying: 'በመመስጠር እና በመፈረም ላይ...',
      zeroNotice:
        'ወደ ቮልቱ የሚጻፈው የተመሰጠረ AES-256 ቬክተር ሃሽ እና SHA-256 የሰነድ ሃሽ ብቻ ነው። ጥሬ ምስሎች ከሚሞሪ ይሰረዛሉ።',
      receiptTitle: 'የምስጠራ ማረጋገጫ ደረሰኝ',
      rawCaptured: 'ጊዜያዊ መረጃ የተወሰደ',
      rawStored: 'የተቀመጠ ጥሬ ሚዲያ',
      vectorDigest: 'AES-256 ቬክተር ሃሽ',
      signatureLabel: 'የኖድ ማረጋገጫ ፊርማ',
      destinationLabel: 'የማከማቻ ቦታ',
      queuedDest: 'አካባቢያዊ የተመሰጠረ ቮልት (ማመሳሰል በመጠበቅ ላይ)',
      cloudDest: 'ወደ SHA-256 ኦዲት ሰንሰለት ተመዝግቧል',
    },
    mesh: {
      title: 'ኦፍላይን-ፈርስት P2P ሜሽ እና አካባቢያዊ ቮልት',
      subtitle: 'የBLE እና Wi-Fi Direct ፓኬት ማስተላለፍ፣ ግጭት መፍጠር እና ማስታረቅ ይሞክሩ።',
      topologyTitle: 'የቦሌ ማዕከል ሪሌይ ቶፖሎጂ',
      transportLabel: 'የማስተላለፊያ ዘዴ',
      relayHopBtn: 'አንድ ሜሽ ሆፕ አስተላልፍ',
      injectConflictBtn: 'ድግግሞሽ ግጭት ፍጠር',
      flushSyncBtn: 'ወረፋውን ወደ ኦዲት አመሳስል',
      resolvePolicyLabel: 'የግጭት መፍቻ ፖሊሲ',
      resolveBtn: 'ግጭቶችን ፍታ',
      vaultTitle: 'አካባቢያዊ የተመሰጠረ ቮልት (SQLite AES-256-GCM)',
      vaultSubtitle: 'የተመሰጠሩ መረጃዎች በስልኩ ላይ ይቀመጣሉ፤ ጥሬ ባዮሜትሪክ ሚዲያ በፍጹም የለም።',
      inspectCipher: 'የተመሰጠረ ፓኬት',
      inspectDecoded: 'ዜሮ-PII ዝርዝር',
      emptyVault: 'በቮልቱ ውስጥ እስካሁን ምዝገባ የለም። እውነተኛ AES-256-GCM ምስጠራን ለማየት ሰራተኛ ይመዝግቡ።',
    },
    security: {
      title: 'ዜሮ-ትረስት ደህንነት እና የማይቀየር ኦዲት',
      subtitle: 'ከISO 27001 እና ከኢትዮጵያ አዋጅ 1321/2024 ጋር የተጣጣመ SHA-256 ሃሽ ሰንሰለት።',
      verifyChainBtn: 'ሰንሰለቱን አረጋግጥ',
      tamperBtn: 'መዛባት ሞክር',
      restoreBtn: 'ሰንሰለቱን መልስ',
      chainValid: 'የሰንሰለት ታማኝነት ተረጋግጧል',
      chainBroken: 'በመዝገቡ ላይ መዛባት ተገኝቷል',
      ledgerTitle: 'የማይቀየሩ የኦዲት ብሎኮች',
      nodesTitle: 'የተረጋገጡ ኤጅ እና ሪሌይ ኖዶች',
      colBlock: 'ብሎክ',
      colEvent: 'ክስተት እና ማጠቃለያ',
      colNode: 'ኖድ እና ፊርማ',
      colCompliance: 'የህግ ማጣቀሻ',
      colHash: 'SHA-256 ሃሽ',
    },
    ai: {
      title: 'Gemini AI የሺፍት ማስታረቅ እና ትንታኔ',
      subtitle: 'የመገኘት ልዩነቶችን፣ የኦፍላይን ማመሳሰልን እና የአመራር ማጠቃለያዎችን በሰርቨር ላይ ያመነጫል።',
      triageBtn: 'ልዩነቶችን ተንትን',
      reconcileBtn: 'ሺፍቶችን አስታርቅ',
      summaryBtn: 'የአመራር ማጠቃለያ አዘጋጅ',
      exceptionsTitle: 'ንቁ የመገኘት ልዩነቶች',
      triageOutputTitle: 'የAI ልዩነት ትንታኔ',
      reconcileOutputTitle: 'የAI ሺፍት ማስታረቅ',
      summaryOutputTitle: 'የአመራር ኦፕሬሽንስ ማጠቃለያ',
      noOutputYet: 'በቀጥታ መረጃ ላይ የተመሰረተ ትንታኔ ለማግኘት ከላይ ያሉትን ቁልፎች ይጫኑ።',
      copyReport: 'ሪፖርቱን ቅዳ',
      copied: 'ተቀድቷል',
    },
    pricing: {
      title: 'የSaaS ዋጋ እና የሃርድዌር ቁጠባ ግምት',
      subtitle: 'ከ863 መነሻ እስከ 5,000 ሰራተኞች የሚሆን ወጪን ከባህላዊ የባዮሜትሪክ ማሽኖች ጋር ያወዳድሩ።',
      billingLabel: 'የክፍያ ጊዜ',
      monthly: 'ወርሃዊ',
      annual: 'ዓመታዊ (-15%)',
      annualSave: '15% ዓመታዊ ቅናሽ ተተግብሯል',
      currencyLabel: 'ምንዛሬ',
      seatsLabel: 'የሰራተኛ ፈቃዶች ብዛት',
      monthlyTotal: 'ወርሃዊ ወጪ',
      annualTotal: 'ዓመታዊ ክፍያ',
      capexSaved: 'የዳነ የሃርድዌር ወጪ',
      terminalsAvoided: 'የባዮሜትሪክ ማሽኖች በነባር ስልኮች ተተክተዋል',
      matrixTitle: 'የእቅድ ንጽጽር ሰንጠረዥ',
    },
  },
};
