import type {
  AdvisorCause,
  AdvisorHistoryItem,
  AdvisorReply,
  AdvisorSimSnapshot,
} from '../types/faultAdvisor';

function normalizeAr(input: string): string {
  return input
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ًٌٍَُِّْـ]/g, '')
    .replace(/[^\p{L}\p{N}\s.#+-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

function diagnoseLiveSnapshot(snap: AdvisorSimSnapshot): AdvisorReply | null {
  const causes: AdvisorCause[] = [];

  if (!snap.main) {
    causes.push({
      title: 'المفتاح الرئيسي على باب اللوحة مفصول (OFF)',
      likelihood: 'high',
      checks: [
        'بص على المفتاح الرئيسي على باب اللوحة وتأكد إنه على وضع ON.',
        'قيس 230V~ على أطراف L1 و N1 في روزتة X1.',
      ],
      fix: 'لف المفتاح الرئيسي لوضع ON وبعدين اضغط زر START الأخضر على الباب.',
      focusTarget: { view: 'door', part: 'main', label: 'المفتاح الرئيسي' },
    });
  } else if (!snap.psuOk) {
    causes.push({
      title: 'الباور سبلاي 24VDC (G-1) مطفي أو عطلان',
      likelihood: 'high',
      checks: [
        'بص على لمبة DC OK الخضراء على الباور سبلاي EDR-120-24.',
        'قيس 230V~ على دخل الباور سبلاي (L/N) وقيس 24VDC على خرجه قبل فيوز F2.',
      ],
      fix: 'تأكد من عدم وجود قفلة على خط الـ 24V، ولو الدخل 230V سليم والخرج 0V غيّر الباور سبلاي.',
      focusTarget: { view: 'panel', part: 'psu', label: 'الباور سبلاي' },
      simFault: { kind: 'fault', code: 'psu', label: 'عطل الباور سبلاي' },
    });
  } else if (!snap.f2) {
    causes.push({
      title: 'فيوز F2 فاصل أو محروق — قاطع خط الـ +24VDC بعد الباور سبلاي',
      likelihood: 'high',
      checks: [
        'لمبة DC OK على الباور سبلاي منوّرة لكن مفيش 24V على روزتة X1 (+24 و 024).',
        'افحص حامل الفيوز F2 وتأكد إنه مقفول والفيوز سليم بالأفوميتر (استمرارية).',
      ],
      fix: 'افحص وجود قفلة على خط الـ 24V الأول، ثم غيّر فيوز F2 واقفل الحامل كويس.',
      focusTarget: { view: 'panel', part: 'f2', label: 'فيوز F2' },
      simFault: { kind: 'fault', code: 'f2', label: 'عطل فيوز F2' },
    });
  }

  if (snap.psuOk && !snap.plcRun) {
    causes.push({
      title: snap.plcFault ? 'الـ PLC فيه خطأ (ERROR) أو كارت الذاكرة مفكوك' : 'الـ PLC على وضع STOP مش RUN',
      likelihood: 'high',
      checks: [
        'بص على لمبة RUN/STOP على الـ S7-1200 (لو صفراء ثابتة يبقى STOP، لو ERROR حمراء راجع الكارت).',
        'تأكد من تركيب كارت الذاكرة MC وكارت الأنالوج SB1232 كويس.',
      ],
      fix: 'رجّع الـ PLC لوضع RUN واتأكد من تثبيت الكروت.',
      focusTarget: { view: 'panel', part: 'plc', label: 'الـ PLC S7-1200' },
      simFault: { kind: 'action', action: 'plc_stop', label: 'وضع PLC STOP' },
    });
  }

  if (snap.psuOk && snap.doorEs) {
    causes.push({
      title: 'زر طوارئ الباب (E-Stop) مضغوط',
      likelihood: 'high',
      checks: [
        'تأكد من زر الفطر الأحمر على باب اللوحة (2S1.2) — قيس 24V بين سلك 11 وسلك 10.',
        'لاحظ إن لمبة I0.0 على الـ PLC طافية واللمبة الحمراء Q0.2 بتفلش.',
      ],
      fix: 'لف زر طوارئ الباب عشان يطلع لبره، وبعدين اضغط START الأخضر عشان K1 يشد.',
      focusTarget: { view: 'door', part: 'es', label: 'طوارئ الباب' },
      simFault: { kind: 'action', action: 'door_es', label: 'طوارئ الباب' },
    });
  } else if (snap.psuOk && (snap.ropeLeft || snap.ropeRight)) {
    const part = snap.ropeLeft ? 'liml' : 'limr';
    causes.push({
      title: snap.ropeLeft ? 'حبل الطوارئ الشمال مسحوب أو سويتش الحبل مفتوح' : 'حبل الطوارئ اليمين مسحوب أو سويتش الحبل مفتوح',
      likelihood: 'high',
      checks: [
        'افحص سويتش حبل الطوارئ على الخط وتأكد إنه معمول له Reset.',
        'قيس استمرارية سلسلة الحبل على أطراف X1 (سلك 14 -> 13 -> 11).',
      ],
      fix: 'رجّع سويتش حبل الطوارئ لوضعه الطبيعي واضغط START على الباب.',
      focusTarget: { view: 'line', part, label: snap.ropeLeft ? 'سويتش الحبل الشمال' : 'سويتش الحبل اليمين' },
      simFault: { kind: 'fault', code: 'lim', label: 'عطل سويتش الحبل' },
    });
  } else if (snap.psuOk && !snap.k1On) {
    causes.push({
      title: 'الكونتاكتور K1 مش ساحب (دائرة الستارت أو اللاتش أو الأمان)',
      likelihood: 'high',
      checks: [
        'اضغط START الأخضر على الباب وراقب هل K1 بيشد ويفصل ولا مش بيشد خالص.',
        'قيس 24V على سلك 10 (واصل لـ K1.13) وسلك 9 (واصل لـ K1.A1) وقت الضغط.',
      ],
      fix: 'لو بيشد ويفصل أول ما تشيل إيدك، افحص نقطة التثبيت المساعدة K1 (13-14). لو مش بيشد، راجع سلسلة الأمان 14→13→11→10.',
      focusTarget: { view: 'panel', part: 'k1', label: 'الكونتاكتور K1' },
      simFault: { kind: 'fault', code: 'k1latch', label: 'عطل لاتش K1' },
    });
  }

  if (snap.psuOk && snap.motorHot) {
    causes.push({
      title: 'حساس حرارة الموتور (%I0.1) قاري سخونية',
      likelihood: 'high',
      checks: [
        'بص على لمبة I0.1 على الـ PLC — منورة ومعاها اللمبة الحمراء Q0.2 بتفلش.',
        'افحص حرارة جسم الموتور ومروحة التبريد وسلك حساس الحرارة على X1 (I0.1).',
      ],
      fix: 'سيب الموتور يبرد وافحص التحميل الميكانيكي وسلك الحساس قبل إعادة التشغيل.',
      focusTarget: { view: 'line', part: 'mot', label: 'الموتور' },
      simFault: { kind: 'fault', code: 'hot', label: 'سخونية الموتور' },
    });
  }

  if (snap.k1On && !snap.f1) {
    causes.push({
      title: 'فيوز F1 فاصل — قاطع 230V~ عن الإنفرتر V20',
      likelihood: 'high',
      checks: [
        'شاشة الإنفرتر V20 مطفية بالكامل رغم إن الكونتاكتور K1 شادد والـ PLC شغال.',
        'قيس 230V~ على دخل وخرج فيوز F1 (أطراف 1 و 2) وتأكد من سلامة الفيوز.',
      ],
      fix: 'افحص سبب ضرب الفيوز (قصر أو سحب تيار عالي) ثم استبدل فيوز F1.',
      focusTarget: { view: 'panel', part: 'f1', label: 'فيوز F1' },
      simFault: { kind: 'fault', code: 'f1', label: 'عطل فيوز F1' },
    });
  } else if (snap.invPowered && !snap.invOk) {
    causes.push({
      title: 'الإنفرتر V20 مسجل عطل (Fault)',
      likelihood: 'high',
      checks: [
        'اقرأ كود العطل على شاشة الإنفرتر (زي F1 تيار زيادة أو A922 مفيش حمل).',
        'افحص كابلات الموتور U/V/W وتأكد إن مفيش قفلة أو تحميل ميكانيكي قافش.',
      ],
      fix: 'عالج السبب الأول وبعدين اعمل Reset للإنفرتر من زر OK/M أو فصل وإعادة الكهرباء.',
      focusTarget: { view: 'panel', part: 'inv', label: 'الإنفرتر V20' },
      simFault: { kind: 'fault', code: 'inv', label: 'عطل الإنفرتر' },
    });
  }

  if (snap.motorPhaseCut) {
    causes.push({
      title: 'فازة مقطوعة من كابل الموتور (U أو V أو W)',
      likelihood: 'high',
      checks: [
        'الإنفرتر بيطلع هرتز لكن السير والعربيات واقفة لأن الموتور شغال على فازتين.',
        'قيس فازات الموتور U-V-W على روزتة X1 وعلى روزتة الموتور نفسها وتأكد من ربط المسامير.',
      ],
      fix: 'اربط أو وصل السلك المقطوع في U/V/W وافحص أمبير الفازات التلاتة بعد التشغيل.',
      focusTarget: { view: 'line', part: 'motBox', label: 'روزتة الموتور' },
      simFault: { kind: 'action', action: 'motor_phase_cut', label: 'قطع فازة موتور' },
    });
  }

  if (snap.psuOk && !snap.hmiLink) {
    causes.push({
      title: 'انقطاع اتصال شاشة السيمنز KTP400 مع الشبكة',
      likelihood: 'medium',
      checks: [
        'تأكد من كابل الإيثرنت ETH3 بين الشاشة وسويتش SW-1، وتأكد إن سويتش SW-1 شغال.',
        'لو الشاشة بتظهر #### مكان الأرقام يبقى اتصال PROFINET مقطوع.',
      ],
      fix: 'ركّب كابل الإيثرنت ETH3 كويس أو شغّل سويتش SW-1 وتأكد من لمبة اللينك.',
      focusTarget: { view: 'panel', part: 'sw', label: 'سويتش الشبكة SW-1' },
      simFault: { kind: 'action', action: 'hmi_eth_unplug', label: 'فصل كابل الشاشة' },
    });
  }

  if (snap.qs[1] && !snap.r2 && snap.invOk) {
    causes.push({
      title: 'الـ PLC بيدي أمر تشغيل (%Q0.1) بس ريليه R2 مش موصّل للإنفرتر',
      likelihood: 'high',
      checks: [
        'لمبة Q0.1 على الـ PLC منورة لكن لمبة/نقطة ريليه R2 مش قافلة.',
        'قيس 24V على ملف R2 (A1-A2) وقيس استمرارية النقطة 11-14 (سلك 8 و 13 للإنفرتر).',
      ],
      fix: 'غيّر ريليه R2 أو تأكد من تثبيته في القاعدة ومن سلك A2 (024V).',
      focusTarget: { view: 'panel', part: 'r2', label: 'ريليه R2' },
      simFault: { kind: 'fault', code: 'rel', label: 'عطل ريليه R2' },
    });
  }

  if (causes.length === 0) {
    return null;
  }

  return {
    summary: `حسب حالة المحاكي دلوقتي: ${snap.activeDiag || 'تم رصد السبب المباشر في اللوحة.'}`,
    causes: causes.slice(0, 3),
    mode: 'offline',
  };
}

export function diagnoseOffline(
  userText: string,
  history: AdvisorHistoryItem[],
  snapshot?: AdvisorSimSnapshot,
): AdvisorReply {
  const norm = normalizeAr(userText);

  // Check if user is asking about the live simulator right now
  if (
    snapshot &&
    hasAny(norm, ['دلوقتي', 'المحاكي', 'حاله اللوحه', 'ايه العطل اللي', 'واقف ليه حاليا', 'اللي حاصل'])
  ) {
    const live = diagnoseLiveSnapshot(snapshot);
    if (live) return live;
    return {
      summary: 'المحاكي حالياً مفيهوش أعطال ظاهرة — الكهرباء والأمان والـ PLC والإنفرتر في وضع طبيعي.',
      causes: [
        {
          title: 'لو السير لسه مش متحرك',
          likelihood: 'medium',
          checks: [
            'تأكد إنك ضغطت زر START الأخضر على باب اللوحة عشان K1 يشد.',
            'تأكد إن مفيش ستيشن على وضع STOP أو HELP أكتر من 5 ثواني.',
          ],
          fix: 'افتح تبويب باب اللوحة واضغط START، ولو التارجت/السرعة صفر زودها من شاشة KTP400.',
          focusTarget: { view: 'door', part: 'start', label: 'زر START' },
        },
      ],
      mode: 'offline',
    };
  }

  // Handle short yes/no follow-up responses using previous assistant context
  const lastAssistant = [...history].reverse().find((m) => m.role === 'assistant')?.text || '';
  const lastNorm = normalizeAr(lastAssistant);
  const isYes = /^(نعم|اه|ايوه|ايوة|صح|موجود|منوره|منور|بيشد|شغال|شغاله)/.test(norm);
  const isNo = /^(لا|لأ|مش|مفيش|طافيه|طافي|مفصول|مفيش|مبيشدش)/.test(norm);

  if ((isYes || isNo) && lastNorm) {
    if (lastNorm.includes('k1') && (lastNorm.includes('بيشد') || lastNorm.includes('لاتش'))) {
      if (isYes) {
        return {
          summary: 'طالما K1 بيشد ويفصل أول ما تشيل إيدك، يبقى العطل محصور في دائرة التثبيت (اللاتش).',
          causes: [
            {
              title: 'عطل نقطة التثبيت المساعدة للكونتاكتور K1 (13-14)',
              likelihood: 'high',
              checks: [
                'قيس 24V على طرف K1.13 (سلك 10) — لازم يكون موجود طول ما الأمان مقفول.',
                'اضغط على بلنجر K1 وقيس استمرارية النقطة المساعدة 13-14 بالأفوميتر.',
                'تأكد إن سلك 9 واصل من K1.14 لملف K1.A1 مش مهزوز.',
              ],
              fix: 'شد مسامير سلك 10 و 9 على K1 (13-14)، ولو النقطة المساعدة محروقة غيّر الكونتاكتور K1.',
              focusTarget: { view: 'panel', part: 'k1', label: 'الكونتاكتور K1' },
              simFault: { kind: 'fault', code: 'k1latch', label: 'عطل لاتش K1' },
            },
          ],
          mode: 'offline',
        };
      }
      return {
        summary: 'طالما K1 مش بيشد خالص وقت الضغط على START، يبقى سلسلة الأمان مقطوعة أو مفيش 24V على الملف.',
        causes: [
          {
            title: 'قطع في سلسلة طوارئ الستيشنات أو حبل الطوارئ أو طوارئ الباب (14→13→12→11→10)',
            likelihood: 'high',
            checks: [
              'قيس 24V على X1 (+24 و 024 بعد فيوز F2) الأول.',
              'تتبع الـ 24V على X1 بالترتيب: 14 (طوارئ ستيشنات يمين) ← 13 (طوارئ شمال) ← 12 (حبل شمال) ← 11 (حبل يمين) ← 10 (بعد طوارئ الباب).',
              'قيس 24V على K1.A1 (سلك 9) وقت الضغط على START وتأكد إن A2 واصل 024V.',
            ],
            fix: 'فك الطوارئ أو رجّع سويتش الحبل، أو أعد ربط السلك المقطوع في السلسلة.',
            focusTarget: { view: 'line', part: 'liml', label: 'حبل الطوارئ' },
            simFault: { kind: 'fault', code: 'lim', label: 'عطل سويتش الحبل' },
          },
        ],
        mode: 'offline',
      };
    }

    if (lastNorm.includes('الانفرتر') && (lastNorm.includes('شاشه') || lastNorm.includes('منوره'))) {
      if (isNo) {
        return {
          summary: 'طالما شاشة الإنفرتر V20 مطفية بالكامل، يبقى كهرباء الـ 230V~ مش واصلة له.',
          causes: [
            {
              title: 'فيوز F1 فاصل أو محروق (تغذية الإنفرتر 230V~)',
              likelihood: 'high',
              checks: [
                'قيس 230V~ على دخل وخرج فيوز F1 (أطراف 1 و 2).',
                'تأكد إن الكونتاكتور K1 شادد ومطلع 230V~ على L1/N1 للإنفرتر.',
              ],
              fix: 'لو F1 محروق افحص شورت دخل الإنفرتر الأول ثم بدّل فيوز F1.',
              focusTarget: { view: 'panel', part: 'f1', label: 'فيوز F1' },
              simFault: { kind: 'fault', code: 'f1', label: 'عطل فيوز F1' },
            },
          ],
          mode: 'offline',
        };
      }
      return {
        summary: 'طالما شاشة الإنفرتر منورة، يبقى الكهرباء واصلة له والمشكلة في أمر التشغيل R2 أو مرجع السرعة أو كود عطل.',
        causes: [
          {
            title: 'ريليه R2 مش بيقفل أمر التشغيل (DI1 أطراف 8 و 13) أو Q0.1 طافي',
            likelihood: 'high',
            checks: [
              'بص على لمبة Q0.1 في الـ PLC — لو منورة افحص لمبة ريليه R2.',
              'قيس استمرارية نقطة R2 (11-14) وسلكي 8 و 13 على الإنفرتر.',
              'تأكد إن بارامتر P0700 = 2 و P1000 = 2 وإن خرج SB1232 (سلك 2 و 5) عليه جهد > 0V.',
            ],
            fix: 'غيّر ريليه R2 لو ملفه شغال ونقطته مفتوحة، أو راجع P0700/P1000 وإشارة AQ0.',
            focusTarget: { view: 'panel', part: 'r2', label: 'ريليه R2' },
            simFault: { kind: 'fault', code: 'rel', label: 'عطل ريليه R2' },
          },
        ],
        mode: 'offline',
      };
    }
  }

  // 1. Motor phase cut / humming / belt stopped while inverter shows Hz
  if (
    hasAny(norm, ['فازه', 'فازة', 'بيزن', 'زنه', 'العربيات واقفه', 'الجنزير واقف', 'u v w', 'a922', 'الموتور بيلف والسير'])
  ) {
    return {
      summary: 'دي علامة كلاسيكية لقطع فازة في كابل الموتور (U/V/W) أو فقدان حمل على خرج الإنفرتر.',
      causes: [
        {
          title: 'قطع فازة من كابل الموتور (U أو V أو W)',
          likelihood: 'high',
          checks: [
            'راقب شاشة الإنفرتر V20: هل بيطلع هرتز أو ظهر إنذار A922 (مفيش حمل)؟',
            'افصل الكهرباء وقيس استمرارية الأسلاك U و V و W من خرج الإنفرتر ← روزتة X1 ← روزتة الموتور.',
            'افحص مسامير التثبيت في روزتة الموتور للتأكد إن مفيش طرف سايح أو مفكوك.',
          ],
          fix: 'أعد ربط الفازة المقطوعة أو غيّر الكابل التالف، وبعد التشغيل قيس أمبير الفازات التلاتة ببنسة الأمبير للتأكد من تساويهم.',
          focusTarget: { view: 'line', part: 'motBox', label: 'روزتة الموتور' },
          simFault: { kind: 'action', action: 'motor_phase_cut', label: 'قطع فازة موتور' },
        },
        {
          title: 'تحميل ميكانيكي قافش أو جنزير معلق',
          likelihood: 'medium',
          checks: [
            'افحص الترس والجنزير والعربيات للتأكد إن مفيش عائق ميكانيكي.',
            'راجع شاشة الإنفرتر لو ظهر عطل F1 (تيار زيادة Overcurrent).',
          ],
          fix: 'فك العائق الميكانيكي وشحّم الجنزير قبل إعادة التشغيل.',
          focusTarget: { view: 'line', part: 'mot', label: 'الموتور والترس' },
        },
      ],
      mode: 'offline',
    };
  }

  // 2. KTP400 HMI / #### / Ethernet / Target or Speed not changing
  if (
    hasAny(norm, ['الشاشه', 'سيمنز', 'ktp', 'hmi', '####', 'الترجت', 'التارجت', 'ايثرنت', 'النت', 'سويتش', 'السرعه مش بتتغير'])
  ) {
    return {
      summary: 'مشاكل شاشة السيمنز KTP400 بتكون غالباً إما فصل كابل الشبكة ETH3 أو تغذية 24V أو إعدادات السرعة AQ0/P1000.',
      causes: [
        {
          title: 'انقطاع اتصال الإيثرنت بين الشاشة KTP400 وسويتش SW-1',
          likelihood: 'high',
          checks: [
            'لو الشاشة شغالة بس بتعرض #### مكان الأرقام أو مش بتأثر في الـ PLC، افحص كابل ETH3 وراء الباب.',
            'بص على لمبات البورتات في سويتش SW-1 جوه اللوحة وتأكد إنه واصل له 24VDC.',
          ],
          fix: 'ركّب كابل الإيثرنت ETH3 كويس في الشاشة والسويتش، واتأكد إن بورت PLC (ETH2) منوّر.',
          focusTarget: { view: 'panel', part: 'sw', label: 'سويتش الشبكة SW-1' },
          simFault: { kind: 'action', action: 'hmi_eth_unplug', label: 'فصل كابل الشاشة' },
        },
        {
          title: 'انقطاع تغذية 24VDC عن شاشة الباب',
          likelihood: 'medium',
          checks: [
            'لو الشاشة مطفية تماماً: قيس 24V على فيشة X80 خلف الشاشة.',
            'تتبع سلك +24 (#4) و 024 (#2) من روزتة X1 لحد باب اللوحة.',
          ],
          fix: 'أعد توصيل سلك +24 أو 024 المقطوع أو راجع الباور سبلاي وفيوز F1.',
          focusTarget: { view: 'door', part: 'hmi', label: 'شاشة KTP400' },
        },
        {
          title: 'لو الشاشة شغالة بس سرعة الموتور مش بتتغير معاها',
          likelihood: 'medium',
          checks: [
            'قيس جهد الخرج التناظري SB1232 (سلك 2 و 5) المفروض يتغير من 0 لـ 10V مع تغيير السرعة.',
            'تأكد من بارامتر الإنفرتر P1000 = 2 (تحكم أنالوج AI1) مش 1 (MOP).',
          ],
          fix: 'اضبط P1000 على 2 وتأكد من سلامة سلك 2 و 5 وكارت SB1232 على الـ PLC.',
          focusTarget: { view: 'panel', part: 'inv', label: 'الإنفرتر V20' },
        },
      ],
      followUp: {
        question: 'هل الشاشة منوّرة وبتظهر علامات #### ولا مطفية تماماً؟',
        yesReply: 'نعم، الشاشة منوّرة وبتظهر ####',
        noReply: 'لا، الشاشة مطفية تماماً',
      },
      mode: 'offline',
    };
  }

  // 3. Red tower light flashing (Q0.2) / overheat / safety chain
  if (hasAny(norm, ['الحمرا', 'الحمراء', 'احمر', 'سخونيه', 'حراره', 'سخن', 'i0.1', 'q0.2'])) {
    return {
      summary: 'اللمبة الحمراء (%Q0.2) في برنامج OB1 بتفلش لما يحصل عطل أمان/طوارئ (!I0.0 أو I0.5 أو I1.0) أو سخونية موتور (I0.1).',
      causes: [
        {
          title: 'سلسلة الأمان مفتوحة أو الكونتاكتور K1 فاصل (%I0.0 = 0)',
          likelihood: 'high',
          checks: [
            'بص على لمبة I0.0 على الـ PLC — لو طافية يبقى إما طوارئ الباب مضغوطة أو حبل الطوارئ مسحوب أو K1 لسه مش شادد.',
            'قيس 24V على سلسلة الأمان في X1 (14 → 13 → 11 → 10).',
          ],
          fix: 'فك طوارئ الباب أو رجّع سويتش حبل الطوارئ وبعدين اضغط زر START الأخضر.',
          focusTarget: { view: 'door', part: 'es', label: 'طوارئ الباب' },
          simFault: { kind: 'action', action: 'door_es', label: 'طوارئ الباب' },
        },
        {
          title: 'حساس حرارة الموتور قاري سخونية (%I0.1 = 1)',
          likelihood: 'high',
          checks: [
            'بص على لمبة I0.1 على الـ PLC — لو منورة يبقى حساس حرارة الموتور فاصل الخط.',
            'افحص حرارة الموتور ومروحة التبريد وسلك I0.1 على روزتة X1.',
          ],
          fix: 'سيب الموتور يبرد وراجع التحميل الميكانيكي وسلامة حساس الحرارة.',
          focusTarget: { view: 'line', part: 'mot', label: 'الموتور' },
          simFault: { kind: 'fault', code: 'hot', label: 'سخونية الموتور' },
        },
        {
          title: 'زر طوارئ مضغوط في أحد الستيشنات (%I0.5 شمال أو %I1.0 يمين)',
          likelihood: 'medium',
          checks: [
            'بص على لمبة I0.5 (طوارئ شمال) و I1.0 (طوارئ يمين) على الـ PLC.',
            'راجع لمبات موديول التوسعة SM 1221 (I2.0..I3.7) عشان تعرف رقم الستيشن بالضبط.',
          ],
          fix: 'لف زر الطوارئ في الستيشن المحدد عشان يطلع لبره وهتطفي اللمبة الحمراء فوراً.',
          focusTarget: { view: 'panel', part: 'sm', label: 'موديول التوسعة SM 1221' },
        },
      ],
      followUp: {
        question: 'بص على الـ PLC: هل لمبة I0.0 طافية ولا لمبة I0.1 هي اللي منوّرة؟',
        yesReply: 'نعم، لمبة I0.0 طافية',
        noReply: 'لا، لمبة I0.1 هي اللي منوّرة',
      },
      mode: 'offline',
    };
  }

  // 4. Yellow tower light (Q0.4) / Help / Side lamps R3/R4 / Buzzer
  if (hasAny(norm, ['الصفرا', 'الصفراء', 'اصفر', 'مساعده', 'help', 'لمبه الجنب', 'لمبات الجنب', 'r3', 'r4', 'الجرس', 'q0.4'])) {
    return {
      summary: 'اللمبة الصفراء (%Q0.4) بتنور في حالة نداء مساعدة (HELP) أو إيقاف (STOP) من أحد الستيشنات، ولمبات الجنب شغالة عبر R3 (يمين) و R4 (شمال).',
      causes: [
        {
          title: 'ستيشن طالب مساعدة (HELP) أو على وضع STOP',
          likelihood: 'high',
          checks: [
            'بص على مداخل الـ PLC: I0.3/I0.4 (شمال) و I0.6/I0.7 (يمين).',
            'اعرف رقم الستيشن من لمبات SM 1221 (I2.0..I2.7 شمال، I3.0..I3.7 يمين) أو شاشة TV.',
            'تذكر: وضع HELP بيدي مهلة 5 ثواني (T1_HELP) وبعدها يوقف السير تلقائياً.',
          ],
          fix: 'ارجع للستيشن ورجّع مفتاح الاختيار لوضع RUN.',
          focusTarget: { view: 'panel', part: 'sm', label: 'موديول SM 1221' },
        },
        {
          title: 'لو لمبة الجنب اليمين مش بتنور رغم وجود نداء — عطل ريليه R3',
          likelihood: 'medium',
          checks: [
            'بص على لمبة Q0.5 (يمين) أو Q0.6 (شمال) على الـ PLC.',
            'افحص ريليه R3 (يمين - طرف 23 على X1) و R4 (شمال - طرف 24 على X1) وتأكد من كومن 024.',
          ],
          fix: 'غيّر ريليه R3 أو R4 لو الملف شغال والنقطة مش موصلة، أو راجع سلك 23/24 على X1.',
          focusTarget: { view: 'panel', part: 'r3', label: 'ريليه R3' },
          simFault: { kind: 'fault', code: 'r3', label: 'عطل ريليه R3' },
        },
      ],
      mode: 'offline',
    };
  }

  // 5. K1 Contactor / Start button / Latch / Safety rope
  if (hasAny(norm, ['الكونتاكتور', 'كونتاكتور', 'k1', 'الستارت', 'ستارت', 'بيفصل', 'اشيل ايدي', 'لاتش', 'الحبل', 'طوارئ'])) {
    return {
      summary: 'مشاكل شد وتثبيت الكونتاكتور K1 بتكون إما في سلسلة الأمان (طوارئ الستيشنات/حبل الطوارئ/طوارئ الباب) أو نقطة التثبيت المساعدة K1 (13-14).',
      causes: [
        {
          title: 'عطل نقطة التثبيت (اللاتش) K1 (13-14) — بيشد ويفصل أول ما تشيل إيدك',
          likelihood: 'high',
          checks: [
            'قيس 24V على طرف K1.13 (سلك 10).',
            'اختبر استمرارية النقطة المساعدة 13-14 لما K1 يشد وتأكد من ربط سلك 9.',
          ],
          fix: 'أعد ربط أسلاك 10 و 9 على 13-14، ولو النقطة تالفة استبدل الكونتاكتور K1.',
          focusTarget: { view: 'panel', part: 'k1', label: 'الكونتاكتور K1' },
          simFault: { kind: 'fault', code: 'k1latch', label: 'عطل لاتش K1' },
        },
        {
          title: 'سويتش حبل الطوارئ مسحوب أو زر طوارئ مضغوط (ستيشن أو باب)',
          likelihood: 'high',
          checks: [
            'تتبع الـ 24V على X1 بالترتيب: +24 ← 14 (طوارئ ستيشنات يمين) ← 13 (طوارئ شمال) ← 12 (حبل شمال) ← 11 (حبل يمين) ← 10 (بعد طوارئ الباب).',
            'تأكد إن لمبة I0.0 على الـ PLC هتنور بمجرد شد K1.',
          ],
          fix: 'اعمل Reset لحبل الطوارئ وفك أي طوارئ مضغوطة ثم اضغط START الأخضر.',
          focusTarget: { view: 'line', part: 'liml', label: 'حبل الطوارئ' },
          simFault: { kind: 'fault', code: 'lim', label: 'عطل سويتش الحبل' },
        },
      ],
      followUp: {
        question: 'لما تضغط START الأخضر، هل الكونتاكتور K1 بيشد ويفصل أول ما تشيل إيدك؟',
        yesReply: 'نعم، K1 بيشد ويفصل أول ما أشيل إيدي',
        noReply: 'لا، K1 مش بيشد خالص',
      },
      mode: 'offline',
    };
  }

  // 6. Panel completely dead / No 24V / PSU / F2
  if (hasAny(norm, ['مفيش كهرباء', 'فاصله خالص', 'ميته', 'اللوحه طافيه', '24', 'الباور سبلاي', 'باور سبلاي', 'f2', 'فيوز 2'])) {
    return {
      summary: 'انقطاع الـ 24VDC عن اللوحة بالكامل سببه المفتاح الرئيسي أو الباور سبلاي G-1 (EDR-120-24) أو فيوز الـ 24V (F2).',
      causes: [
        {
          title: 'فيوز F2 فاصل أو محروق (فيوز خرج الـ +24VDC بعد الباور سبلاي)',
          likelihood: 'high',
          checks: [
            'بص على لمبة DC OK الخضراء على الباور سبلاي — لو منوّرة بس مفيش 24V على X1 (+24/024) يبقى F2 فاصل.',
            'افحص استمرارية فيوز F2 وتأكد إن الحامل مقفول كويس.',
          ],
          fix: 'افحص وجود قفلة على خط الـ 24V قبل التبديل، ثم غيّر فيوز F2 بنفس الأمبير.',
          focusTarget: { view: 'panel', part: 'f2', label: 'فيوز F2' },
          simFault: { kind: 'fault', code: 'f2', label: 'عطل فيوز F2' },
        },
        {
          title: 'الباور سبلاي EDR-120-24 عطلان أو في وضع حماية (Short Circuit)',
          likelihood: 'high',
          checks: [
            'قيس 230V~ على دخل الباور سبلاي (L/N) وتأكد إن المفتاح الرئيسي ON.',
            'بص على لمبة DC OK الخضراء في الباور سبلاي وقيس خرجه قبل F2 (المفروض 24.0V DC).',
            'لو الدخل 230V سليم والخرج 0V، افتح F2 مؤقتاً عشان تتأكد العطل في الباور سبلاي ولا قفلة خارجية.',
          ],
          fix: 'لو الباور سبلاي مطلع 0V بعد فصل الحمل، استبدل الباور سبلاي EDR-120-24.',
          focusTarget: { view: 'panel', part: 'psu', label: 'الباور سبلاي' },
          simFault: { kind: 'fault', code: 'psu', label: 'عطل الباور سبلاي' },
        },
      ],
      mode: 'offline',
    };
  }

  // 7. Counter sensor I0.2
  if (hasAny(norm, ['العداد', 'عد', 'بيعد', 'سنسور', 'i0.2', 'الانتاج'])) {
    return {
      summary: 'عدم عد الإنتاج سببه سنسور العدّاد (%I0.2) أو تغذيته 24V أو السلك الواصل لـ X1.',
      causes: [
        {
          title: 'عطل سنسور العدّاد أو فصل سلك %I0.2',
          likelihood: 'high',
          checks: [
            'مرّر عربية أو جسم قدام سنسور العدّاد وراقب لمبة السنسور ولمبة I0.2 على الـ PLC.',
            'قيس 24VDC واصلة للسنسور وقيس خرج الإشارة على طرف I0.2 في روزتة X1.',
          ],
          fix: 'اضبط مسافة السنسور أو اربط سلك I0.2، ولو اللمبة مش بتنور مع وجود 24V غيّر السنسور.',
          focusTarget: { view: 'line', part: 'cnt', label: 'سنسور العدّاد' },
          simFault: { kind: 'fault', code: 'cnt', label: 'عطل سنسور العدّاد' },
        },
      ],
      mode: 'offline',
    };
  }

  // 8. Station box fault (wire 6 +24V / STOP wire / diodes)
  if (hasAny(norm, ['ستيشن', 'علبه', 'بوكس', 'دايود', 'سلك 6', 'stop'])) {
    return {
      summary: 'أعطال علب الستيشنات بتكون غالباً فصل سلك +24V (سلك 6) أو فصل سلك STOP أو تلف دايود في البوردة الصفراء.',
      causes: [
        {
          title: 'فصل سلك STOP داخل علبة الستيشن (يوقف الخط كله)',
          likelihood: 'high',
          checks: [
            'بص على لمبات I0.4 (STOP شمال) أو I0.7 (STOP يمين) ولمبات SM 1221 لتحديد رقم الستيشن.',
            'افتح علبة الستيشن وقيس استمرارية مفتاح الاختيار وسلك STOP.',
          ],
          fix: 'أعد توصيل سلك STOP المقطوع وشد مسامير التوصيل داخل العلبة.',
          focusTarget: { view: 'station', part: 'station', label: 'علبة الستيشن' },
          simFault: { kind: 'fault', code: 'ststop', stationIdx: 2, label: 'سلك STOP في ستيشن' },
        },
        {
          title: 'فصل سلك +24V (سلك 6) داخل علبة الستيشن',
          likelihood: 'medium',
          checks: [
            'قيس 24VDC بين سلك 6 (+24V) و 024 داخل العلبة.',
            'افحص الدايودات على البوردة الصفراء بوضع الدايود في الأفوميتر.',
          ],
          fix: 'أعد توصيل سلك 6 (+24V) أو استبدل الدايود التالف.',
          focusTarget: { view: 'station', part: 'station', label: 'علبة الستيشن' },
          simFault: { kind: 'fault', code: 'st24', stationIdx: 2, label: 'فصل سلك 6 (+24V)' },
        },
      ],
      mode: 'offline',
    };
  }

  // 9. PC1 / TV / R1 relay / downtime monitor
  if (hasAny(norm, ['كمبيوتر', 'الكمبيوتر', 'pc', 'التلفزيون', 'tv', 'شاشه التلفزيون', 'r1', 'بريزه', 'التوقف'])) {
    return {
      summary: 'تغذية الكمبيوتر PC1 وشاشة الـ TV بتمر من خلال ريليه R1 (%Q0.0) وبريزة SK-1 وشاحن HP.',
      causes: [
        {
          title: 'انقطاع تغذية PC1 عبر ريليه R1 أو بريزة SK-1 أو شاحن HP',
          likelihood: 'high',
          checks: [
            'تأكد إن الـ PLC في وضع RUN ولمبة Q0.0 منوّرة وريليه R1 شادد.',
            'قيس 230V~ على بريزة SK-1 وتأكد من فيشة شاحن HP وكابل C13 وكابل DC.',
          ],
          fix: 'تأكد من تثبيت ريليه R1 وكابل الكهرباء C13 وشاحن HP.',
          focusTarget: { view: 'panel', part: 'r1', label: 'ريليه R1' },
        },
        {
          title: 'الكمبيوتر شغال بس مش بيسجل أوقات التوقف (انقطاع الشبكة)',
          likelihood: 'medium',
          checks: [
            'افحص كابل ETH1 (للكمبيوتر) و ETH2 (للـ PLC) على سويتش SW-1.',
          ],
          fix: 'أعد تثبيت كابلات الشبكة وتأكد من لمبات اللينك على SW-1.',
          focusTarget: { view: 'panel', part: 'pc', label: 'الكمبيوتر PC1' },
        },
      ],
      mode: 'offline',
    };
  }

  // 10. Inverter V20 / Motor not turning / F1 / R2
  if (
    hasAny(norm, ['موتور', 'الموتور', 'السير', 'الخط واقف', 'مش بيلف', 'مش شغال', 'انفرتر', 'الإنفرتر', 'v20', 'f1', 'فيوز 1', 'r2', 'واقف'])
  ) {
    return {
      summary: 'لو الخط أو الموتور مش بيلف، بنفحص بالترتيب: كهرباء الإنفرتر (K1 وفيوز F1) ← أمر التشغيل من PLC وريليه R2 ← كود عطل الإنفرتر أو مرجع السرعة.',
      causes: [
        {
          title: 'عطل فيوز F1 (انقطاع 230V~ عن الإنفرتر V20)',
          likelihood: 'high',
          checks: [
            'بص على شاشة الإنفرتر V20: لو مطفية تماماً رغم إن K1 شادد والـ PLC شغال، قيس 230V~ على دخل وخرج فيوز F1.',
          ],
          fix: 'استبدل فيوز F1 بعد التأكد من عدم وجود شورت على دخل الإنفرتر.',
          focusTarget: { view: 'panel', part: 'f1', label: 'فيوز F1' },
          simFault: { kind: 'fault', code: 'f1', label: 'عطل فيوز F1' },
        },
        {
          title: 'عطل ريليه R2 أو فقدان أمر التشغيل %Q0.1 للإنفرتر (أطراف 8 و 13)',
          likelihood: 'high',
          checks: [
            'بص على لمبة Q0.1 في الـ PLC: لو طافية راجع شروط التشغيل (I0.0=1، وباقي مداخل التوقف/الحرارة = 0).',
            'لو Q0.1 منوّرة، قيس ملف ريليه R2 ونقطة التلامس 11-14 الواصلة لأطراف 8 و 13 في الإنفرتر.',
            'تأكد من بارامترات V20: P0700 = 2 و P1000 = 2.',
          ],
          fix: 'غيّر ريليه R2 لو نقطته مفتوحة، أو اضبط P0700/P1000 وافحص إشارة 0-10V على سلك 2 و 5.',
          focusTarget: { view: 'panel', part: 'r2', label: 'ريليه R2' },
          simFault: { kind: 'fault', code: 'rel', label: 'عطل ريليه R2' },
        },
        {
          title: 'عطل داخلي على الإنفرتر V20 (مثل F1 تيار زيادة)',
          likelihood: 'medium',
          checks: [
            'اقرأ كود العطل على شاشة V20 وافحص كابلات الموتور U/V/W والتحميل الميكانيكي.',
          ],
          fix: 'عالج سبب التحميل أو الشورت وبعدين اعمل Reset للإنفرتر.',
          focusTarget: { view: 'panel', part: 'inv', label: 'الإنفرتر V20' },
          simFault: { kind: 'fault', code: 'inv', label: 'عطل الإنفرتر' },
        },
      ],
      followUp: {
        question: 'شاشة الإنفرتر V20 منوّرة دلوقتي ولا مطفية خالص؟',
        yesReply: 'نعم، شاشة الإنفرتر منوّرة',
        noReply: 'لا، شاشة الإنفرتر مطفية خالص',
      },
      mode: 'offline',
    };
  }

  // Fallback general diagnostic guide
  return {
    summary: 'عشان أحدد لك العطل بدقة في لوحة كاروسيل كوشا، اكتب لي اللي شايفه قدامك (زي حالة اللمبات، الكونتاكتور K1، شاشة الإنفرتر أو الشاشة السيمنز).',
    causes: [
      {
        title: 'فحص سريع لبداية التشخيص (30 ثانية)',
        likelihood: 'high',
        checks: [
          '1) الباور سبلاي G-1: هل فيه 24VDC على X1 (+24/024) ولمبة RUN في الـ PLC خضراء؟',
          '2) الكونتاكتور K1 ولمبة I0.0: هل K1 شادد ولا اللمبة الحمراء Q0.2 بتفلش؟',
          '3) الإنفرتر V20 وريليه R2: هل شاشة الإنفرتر منوّرة ولمبة Q0.1 شغالة؟',
        ],
        fix: 'اكتب لي نتيجة أي نقطة من دول وهقولك السلك والقطعة اللي تفحصها فوراً.',
        focusTarget: { view: 'panel', part: 'plc', label: 'الـ PLC S7-1200' },
      },
    ],
    mode: 'offline',
  };
}
