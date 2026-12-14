import type { AudienceId, LanguageCode } from '../types/greeting';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  speechCodes: string[];
  regionNote: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    speechCodes: ['en-GH', 'en-GB', 'en-US', 'en'],
    regionNote: 'Global & Ghanaian English',
  },
  {
    code: 'tw',
    name: 'Twi (Akan)',
    nativeName: 'Akan (Twi)',
    speechCodes: ['ak', 'tw', 'ak-GH', 'tw-GH'],
    regionNote: 'Preserves ɛ, ɔ characters',
  },
  {
    code: 'gaa',
    name: 'Ga',
    nativeName: 'Gã',
    speechCodes: ['gaa', 'gaa-GH'],
    regionNote: 'Preserves ɛ, ɔ, ŋ characters',
  },
  {
    code: 'ee',
    name: 'Ewe',
    nativeName: 'Eʋegbe',
    speechCodes: ['ee', 'ee-GH'],
    regionNote: 'Preserves ɛ, ɔ, ɖ, ƒ, ɣ, ʋ characters',
  },
  {
    code: 'dag',
    name: 'Dagbani',
    nativeName: 'Dagbanli',
    speechCodes: ['dag', 'dag-GH'],
    regionNote: 'Preserves ɛ, ɔ, ŋ, ɣ, ʒ characters',
  },
];

export interface UiStrings {
  studioTitle: string;
  customizeTab: string;
  previewTab: string;
  shareExport: string;
  saveCard: string;
  myCards: string;
  languageLabel: string;
  recipientLabel: string;
  audienceLabel: string;
  headlineLabel: string;
  messageLabel: string;
  senderLabel: string;
  listenButton: string;
  pauseButton: string;
  resumeButton: string;
  stopButton: string;
  openGreetingButton: string;
  verifiedBadge: string;
  aiBadge: string;
  customBadge: string;
  createYourOwn: string;
  groupGreetingHeading: string;
  contributePrompt: string;
}

export const UI_TRANSLATIONS: Record<LanguageCode, UiStrings> = {
  en: {
    studioTitle: 'Christmas & Celebration Studio',
    customizeTab: 'Customize Card',
    previewTab: 'Live Preview',
    shareExport: 'Share & Export',
    saveCard: 'Save',
    myCards: 'Library',
    languageLabel: 'Language',
    recipientLabel: 'To (Recipient)',
    audienceLabel: 'Relationship',
    headlineLabel: 'Headline',
    messageLabel: 'Personal Message',
    senderLabel: 'From (Signature)',
    listenButton: 'Listen',
    pauseButton: 'Pause',
    resumeButton: 'Resume',
    stopButton: 'Stop',
    openGreetingButton: 'Open Greeting',
    verifiedBadge: 'Verified Translation',
    aiBadge: 'AI-Generated Translation',
    customBadge: 'Custom Message',
    createYourOwn: 'Create Your Own',
    groupGreetingHeading: 'Group Wishes',
    contributePrompt: 'Add your wish to this card',
  },
  tw: {
    studioTitle: 'Buronya Nkyia Adwumayɛbea',
    customizeTab: 'Siesie Krataa',
    previewTab: 'Hwɛ Mfatoho',
    shareExport: 'Kyɛ & Twe',
    saveCard: 'Sie',
    myCards: 'Me Nkrataa',
    languageLabel: 'Kasa',
    recipientLabel: 'De ma (Din)',
    audienceLabel: 'Abusuabɔ',
    headlineLabel: 'Atifi Asɛm',
    messageLabel: 'Wo Nkyia Asɛm',
    senderLabel: 'Efiri (Wo Din)',
    listenButton: 'Tie Nkyia',
    pauseButton: 'Gyae kakra',
    resumeButton: 'Toa so',
    stopButton: 'Gyae',
    openGreetingButton: 'Bue Nkyia Krataa',
    verifiedBadge: 'Nkyerɛaseɛ a Wɔahwɛ Mu',
    aiBadge: 'AI Nkyerɛaseɛ',
    customBadge: 'Wo Ankasa Nkyerɛwee',
    createYourOwn: 'Yɛ Wo Deɛ',
    groupGreetingHeading: 'Kuw Nkyia',
    contributePrompt: 'Fa wo nkyia ka ho',
  },
  gaa: {
    studioTitle: 'Blɔnya Ŋamɔɔ Wolo Tsumɔ',
    customizeTab: 'Saa Wolo Lɛ',
    previewTab: 'Kwɛmɔ Tsɔ',
    shareExport: 'Jaa & He',
    saveCard: 'Tsuu',
    myCards: 'Mi Woji',
    languageLabel: 'Wiemɔ',
    recipientLabel: 'Kɛha (Gbɛi)',
    audienceLabel: 'Weku',
    headlineLabel: 'Yitso',
    messageLabel: 'Ŋamɔɔ Sane',
    senderLabel: 'Kɛjɛ (Ogbei)',
    listenButton: 'Bo Ŋamɔɔ Toi',
    pauseButton: 'Mɛ fioo',
    resumeButton: 'Tsaa nɔ',
    stopButton: 'Fɔɔ',
    openGreetingButton: 'Gbele Ŋamɔɔ Wolo',
    verifiedBadge: 'Tsɔɔmɔ Ni Akwɛ Mli',
    aiBadge: 'AI Tsɔɔmɔ',
    customBadge: 'Bo Diɛŋtsɛ Wiemɔ',
    createYourOwn: 'Feemɔ Onɔ',
    groupGreetingHeading: 'Kuu Ŋamɔɔ',
    contributePrompt: 'Okɛ oŋamɔɔ afata he',
  },
  ee: {
    studioTitle: 'Blunya Gbedoname Dɔwɔƒe',
    customizeTab: 'Trɔ Asi Le Eŋu',
    previewTab: 'Kpɔe Do Ŋgɔ',
    shareExport: 'Ma & Wɔ Kɔpi',
    saveCard: 'Dzra Ɖo',
    myCards: 'Nye Agbalẽwo',
    languageLabel: 'Gbe',
    recipientLabel: 'Na (Ŋkɔ)',
    audienceLabel: 'Ƒomedodo',
    headlineLabel: 'Tanya',
    messageLabel: 'Gbedoname Gbe',
    senderLabel: 'Tso (Wò Ŋkɔ)',
    listenButton: 'Ðo To Gbedoname',
    pauseButton: 'Tɔ Vie',
    resumeButton: 'Yi Edzi',
    stopButton: 'Tɔ',
    openGreetingButton: 'Ʋu Gbedoname',
    verifiedBadge: 'Gbeɖeɖe Si Wokpɔ Eŋu',
    aiBadge: 'AI Gbeɖeɖe',
    customBadge: 'Wò Ŋutɔ Wò Nya',
    createYourOwn: 'Wɔ Wò Tɔ',
    groupGreetingHeading: 'Habɔbɔ Gbedoname',
    contributePrompt: 'Tsɔ wò gbedoname kpe ɖe eŋu',
  },
  dag: {
    studioTitle: 'Burinya Puhigu Tuma Duu',
    customizeTab: 'Mali Gbaŋɔ',
    previewTab: 'Nyɛli Pɔi',
    shareExport: 'Piri & Deegi',
    saveCard: 'Sɔŋmi',
    myCards: 'N Gbaŋa',
    languageLabel: 'Zuliya',
    recipientLabel: 'N-ti (Yuli)',
    audienceLabel: 'Simli',
    headlineLabel: 'Zugu',
    messageLabel: 'Puhigu Yɛltɔɣa',
    senderLabel: 'Yi (A Yuli)',
    listenButton: 'Wummi Puhigu',
    pauseButton: 'Zanimi Biɛla',
    resumeButton: 'Tuɣimi',
    stopButton: 'Zanimi',
    openGreetingButton: 'Yoomi Puhigu',
    verifiedBadge: 'Lɛbigibu Din Vihiya',
    aiBadge: 'AI Lɛbigibu',
    customBadge: 'A Maŋmaŋa Yɛltɔɣa',
    createYourOwn: 'Nammi A Dini',
    groupGreetingHeading: 'Laɣingu Puhigu',
    contributePrompt: 'Pahimi a puhigu',
  },
};

export interface VerifiedGreetingTemplate {
  badgeText: string;
  title: string;
  message: string;
  postscript: string;
  dateLabel: string;
}

/**
 * Verified culturally accurate Christmas wishes across all 5 languages and 6 audiences.
 */
export const VERIFIED_CHRISTMAS_GREETINGS: Record<
  LanguageCode,
  Record<AudienceId, VerifiedGreetingTemplate>
> = {
  en: {
    friends: {
      badgeText: 'Merry Christmas',
      title: 'Wishing You a Season of Warmth & Joy',
      message:
        'May your Christmas sparkle with laughter, unhurried conversations, and cherished memories with the people you love. Grateful for your friendship all year round!',
      postscript: 'P.S. Let us celebrate together soon!',
      dateLabel: 'Christmas 2026',
    },
    family: {
      badgeText: 'Family Christmas',
      title: 'Home, Peace & Blessings This Christmas',
      message:
        'Thank you for being my anchor and my greatest blessing. May our home be filled with gratitude, joyful meals, warmth, and peace throughout the festive season.',
      postscript: 'With all my love and gratitude.',
      dateLabel: 'Christmas 2026',
    },
    partner: {
      badgeText: 'My Christmas Wish',
      title: 'Every Season Shines Brighter With You',
      message:
        'You are my favorite gift in every season. Thank you for filling this year with tenderness, laughter, and steady love. Wishing us a cozy, magical Christmas together.',
      postscript: 'Forever yours.',
      dateLabel: 'Christmas 2026',
    },
    classmates: {
      badgeText: 'Season’s Greetings',
      title: 'Cheers to Rest, Joy & A Bright Year Ahead',
      message:
        'We made it through another busy term! Wishing you a peaceful Christmas break full of good rest, celebration with loved ones, and fresh energy for what comes next.',
      postscript: 'See you next semester!',
      dateLabel: 'Christmas 2026',
    },
    colleagues: {
      badgeText: 'Season’s Greetings',
      title: 'Warm Wishes & Gratitude for a Great Year',
      message:
        'Working alongside you has been a privilege this year. Wishing you and your loved ones a restful, joyful Christmas and continued success in the year ahead.',
      postscript: 'Warm regards for the holidays.',
      dateLabel: 'Christmas 2026',
    },
    customers: {
      badgeText: 'With Appreciation',
      title: 'Thank You & Warmest Christmas Wishes',
      message:
        'We are deeply grateful for your trust and partnership throughout this year. May your Christmas season bring peace, joy, and bright opportunities for you and your family.',
      postscript: 'Thank you for being part of our journey.',
      dateLabel: 'Christmas 2026',
    },
  },
  tw: {
    friends: {
      badgeText: 'Afehyia Pa',
      title: 'Buronya Nhyira ne Anigyeɛ Nka Wo',
      message:
        'Mema wo Afehyia Pa! Onyankopɔn mma saa Buronya yi mfa asomdwoeɛ, anigyeɛ, ne akwahosan pa mmrɛ wo. Meda wo ase wɔ wo adamfofa pa no ho afe yi nyinaa.',
      postscript: 'Yɛbɛhyia ama yɛn ani agye bio!',
      dateLabel: 'Buronya 2026',
    },
    family: {
      badgeText: 'Abusua Buronya',
      title: 'Asomdwoeɛ ne Nhyira Wɔ Yɛn Fie',
      message:
        'Me dɔfo abusua, Afehyia Pa! Meda mo ase wɔ mo dɔ ne mmoa ho. Onyame nhyira yɛn fie na ɔmma yɛn nnya akwahosan, biakoyɛ, ne anigyeɛ wɔ afe foforɔ yi mu.',
      postscript: 'Me dɔ mo nyinaa.',
      dateLabel: 'Buronya 2026',
    },
    partner: {
      badgeText: 'Me Dɔfo Buronya',
      title: 'Me Dɔ Ma Wo Wɔ Buronya Yi Mu',
      message:
        'Wo ne me Buronya akyɛdeɛ a ɛkyɛn so. Meda wo ase sɛ woma m’ani gye daa. Mempɛ sɛ asomdwoeɛ ne ɔdɔ pa nkoaa na ɛtena yɛn ntam daa nyinaa. Afehyia Pa!',
      postscript: 'Medɔ wo kɛse.',
      dateLabel: 'Buronya 2026',
    },
    classmates: {
      badgeText: 'Afehyia Pa',
      title: 'Ahomegyeɛ ne Anigyeɛ Wɔ Akwanmma Yi Mu',
      message:
        'Ayekoo wɔ afe yi adesua ho! Mempɛ sɛ wonya ahomegyeɛ pa, anigyeɛ wɔ wo abusua mu, ne ahoɔden foforɔ de bɛtoa adesua so afe a ɛreba no mu. Afehyia Pa!',
      postscript: 'Yɛbɛhyia wɔ sukuu mu bio!',
      dateLabel: 'Buronya 2026',
    },
    colleagues: {
      badgeText: 'Buronya Nkyia',
      title: 'Ayekoo ne Afehyia Pa Wɔ Adwuma Mu',
      message:
        'Meda wo ase wɔ yɛn adwumayɛ bom pa no ho afe yi. Onyankopɔn mma wo ne wo abusua nnya asomdwoeɛ, anigyeɛ, ne nkonimdie wɔ afe foforɔ a ɛreba no mu.',
      postscript: 'Nkyia pa firi me hɔ.',
      dateLabel: 'Buronya 2026',
    },
    customers: {
      badgeText: 'Aseda Nkyia',
      title: 'Yɛda Mo Ase — Afehyia Pa!',
      message:
        'Yɛda mo ase kɛse wɔ mo gyidie ne mo mmoa a mode maa yɛn afe yi nyinaa. Yɛpɛ sɛ Buronya yi de asomdwoeɛ, anigyeɛ, ne nkɔsoɔ brɛ mo ne mo abusua.',
      postscript: 'Medaase pii sɛ mo ne yɛn yɛ adwuma.',
      dateLabel: 'Buronya 2026',
    },
  },
  gaa: {
    friends: {
      badgeText: 'Afi oo Afi',
      title: 'Blɔnya Miishɛɛ kɛ Toiŋjɔlɛ Ha Bo',
      message:
        'Miiŋa bo Blɔnya kɛ Afi oo Afi! Nyɔŋmɔ aha bo toiŋjɔlɛ, hewalɛ kpakpa, kɛ miishɛɛ babaoo yɛ oblaŋmɛi ateŋ. Oyiwaladɔŋŋ yɛ onaanyobɔɔ kpakpa lɛ hewɔ.',
      postscript: 'Wɔbaakpe kɛ miishɛɛ!',
      dateLabel: 'Blɔnya 2026',
    },
    family: {
      badgeText: 'Weku Blɔnya',
      title: 'Jɔɔmɔ kɛ Suɔmɔ Yɛ Wɔ Shĩa',
      message:
        'Mi weku ni misumɔɔ nyɛ, Afi oo Afi! Nyɛyiwaladɔŋŋ yɛ nyɛ suɔmɔ kɛ yelikɛbuamɔ lɛ hewɔ. Nyɔŋmɔ ajɔɔ wɔ shĩa kɛ toiŋjɔlɛ kɛ ekomefeemɔ.',
      postscript: 'Misumɔɔ nyɛ pii.',
      dateLabel: 'Blɔnya 2026',
    },
    partner: {
      badgeText: 'Mi Suɔlɔ Blɔnya',
      title: 'Bo Ji Mi Miishɛɛ Yɛ Blɔnya Nɛɛ Mli',
      message:
        'Bo ji mikeenii ni fe fɛɛ yɛ afi nɛɛ mli. Oyiwaladɔŋŋ akɛ ohaa mimii shɛɔ daa. Miishɛɛ, toiŋjɔlɛ, kɛ suɔmɔ kpakpa afee wɔnɔ daa. Afi oo Afi!',
      postscript: 'Misumɔɔ bo daa.',
      dateLabel: 'Blɔnya 2026',
    },
    classmates: {
      badgeText: 'Afi oo Afi',
      title: 'Hejɔɔmɔ kɛ Miishɛɛ Yɛ Blɔnya Nɛɛ Mli',
      message:
        'Oyiwaladɔŋŋ yɛ afi nɛɛ nikasemɔ he! Miishɛɛ kɛ hejɔɔmɔ kpakpa afee onɔ yɛ Blɔnya gbɛfãa nɛɛ mli, koni wɔkpe ekoŋŋ kɛ hewalɛ hee.',
      postscript: 'Wɔbaakpe yɛ skul ekoŋŋ!',
      dateLabel: 'Blɔnya 2026',
    },
    colleagues: {
      badgeText: 'Blɔnya Ŋamɔɔ',
      title: 'Nyɛyiwaladɔŋŋ kɛ Afi oo Afi Yɛ Nitsumɔ Mli',
      message:
        'Miiŋa nyɛ Blɔnya kɛ Afi oo Afi! Nyɛyiwaladɔŋŋ yɛ nitsumɔ kpakpa ni wɔfee ekome yɛ afi nɛɛ mli. Nyɔŋmɔ aha nyɛ kɛ nyɛ wekui aná toiŋjɔlɛ kɛ omanyeyeli.',
      postscript: 'Ŋamɔɔ kpakpa.',
      dateLabel: 'Blɔnya 2026',
    },
    customers: {
      badgeText: 'Shidaa Ŋamɔɔ',
      title: 'Nyɛyiwaladɔŋŋ — Afi oo Afi!',
      message:
        'Wɔmiida nyɛ shi babaoo yɛ nyɛ hekɛnɔfɔɔ kɛ sɛɛfimɔ lɛ hewɔ yɛ afi nɛɛ mli. Wɔmiishwe akɛ Blɔnya nɛɛ aba kɛ toiŋjɔlɛ, miishɛɛ, kɛ jɔɔmɔ aha nyɛ fɛɛ.',
      postscript: 'Wɔdaa nyɛ shi.',
      dateLabel: 'Blɔnya 2026',
    },
  },
  ee: {
    friends: {
      badgeText: 'Blunya Na Wò',
      title: 'Dzidzɔ kple Ŋutifafa Nava Wò Dzi Le Blunya Me',
      message:
        'Medo Blunya dzidzɔ na wò! Mawu na ŋutifafa, lãmesẽ, kple dzidzɔ gã nava wò kple wò lɔlɔ̃tɔwo dzi. Akpe na wò ɖe xɔlɔ̃wɔwɔ nyui si nèɖe fia le ƒe sia me ta.',
      postscript: 'Míado go kpuie le dzidzɔ me!',
      dateLabel: 'Blunya 2026',
    },
    family: {
      badgeText: 'Ƒome Blunya',
      title: 'Mawu Ƒe Yayra Le Míaƒe Aƒe Me',
      message:
        'Nye ƒome lɔlɔ̃awo, Blunya na mi! Akpe na mi ɖe miaƒe lɔlɔ̃ kple kpekpeɖeŋu ta. Mawu neyra míaƒe aƒe kple ŋutifafa, ɖekawɔwɔ, kple dzidzɔ le ƒe yeye si gbɔna la me.',
      postscript: 'Melɔ̃ mi katã.',
      dateLabel: 'Blunya 2026',
    },
    partner: {
      badgeText: 'Nye Lɔlɔ̃tɔ Blunya',
      title: 'Wòe Nye Nye Blunya Nunana Gãtɔ',
      message:
        'Akpe na wò be nèdoa dzidzɔ nam gbe sia gbe. Medi be ŋutifafa kple lɔlɔ̃ vavã nanɔ mía dome ɖaa. Blunya kple Ƒe Yeye nyui na wò, nye lɔlɔ̃tɔ!',
      postscript: 'Melɔ̃ wò ɖaa.',
      dateLabel: 'Blunya 2026',
    },
    classmates: {
      badgeText: 'Blunya Na Mi',
      title: 'Dzudzɔ Nyui kple Dzidzɔ Le Mɔkeke Sia Me',
      message:
        'Ayekoo na ƒe sia me nusɔsrɔ̃! Medi na wò be nàkpɔ dzudzɔ nyui, dzidzɔ kple ŋusẽ yeye le Blunya mɔkeke sia me hafi míaƒo ƒu ake.',
      postscript: 'Míagakpe le suku!',
      dateLabel: 'Blunya 2026',
    },
    colleagues: {
      badgeText: 'Blunya Gbedoname',
      title: 'Akpe kple Blunya Nyui Le Dɔwɔwɔ Me',
      message:
        'Akpe na wò ɖe dɔwɔwɔ kple ɖekawɔwɔ nyui si míewɔ le ƒe sia me ta. Mawu nena ŋutifafa, dzidzɔ, kple dzidzedzekpɔkpɔ wò kple wò ƒome.',
      postscript: 'Kple bubu gã tso gbɔnye.',
      dateLabel: 'Blunya 2026',
    },
    customers: {
      badgeText: 'Akpedada',
      title: 'Míeda Akpe Na Mi — Blunya Na Mi!',
      message:
        'Míeda akpe gã na mi ɖe miaƒe kakaɖedzi kple asikpekpeɖeŋu ta le ƒe sia me. Míedi be Blunya sia nahena ŋutifafa, dzidzɔ, kple yayra avɛ na mi kple miaƒe ƒomewo.',
      postscript: 'Akpe ɖe miaƒe hadede ta.',
      dateLabel: 'Blunya 2026',
    },
  },
  dag: {
    friends: {
      badgeText: 'Burinya Puhigu',
      title: 'Suhudoo ni Suhudɔm Ti A Burinya Ni',
      message:
        'N puhiri a Burinya ni yuun’ palli! Naawuni niŋmi suhudoo, alaafee, ni suhudɔm a ni a zɔri sunsuuni. N paɣi a pam a zɔtali suŋ yuuni ŋɔ ni.',
      postscript: 'Ti ni laɣim yaha suhudɔm ni!',
      dateLabel: 'Burinya 2026',
    },
    family: {
      badgeText: 'Daŋ Burinya',
      title: 'Naawuni Alibarika Ti Ti Yiŋa',
      message:
        'N daŋ yuli nima, Burinya ni suhudoo! N paɣi ya pam ya yurilim ni sɔŋsim zuɣu. Naawuni niŋmi ti yiŋa alaafee, nangbani yini, ni suhudɔm.',
      postscript: 'N yuri ya pam.',
      dateLabel: 'Burinya 2026',
    },
    partner: {
      badgeText: 'N Yurilim Burinya',
      title: 'Nyini N-nyɛ N Burinya Pini Titali',
      message:
        'N paɣi a pam ni a ni tiri ma suhudɔm biɛɣu kam. N bɔri ni suhudoo ni yurilim kpaŋsi ti sunsuuni kuli mali wɔra. Burinya ni suhudɔm ti a!',
      postscript: 'N yuri a kuli mali wɔra.',
      dateLabel: 'Burinya 2026',
    },
    classmates: {
      badgeText: 'Burinya Puhigu',
      title: 'Vuhim Suŋ ni Suhudɔm Chɛbu Ŋɔ Ni',
      message:
        'Tuma pam yuuni ŋɔ karim ni! N bɔri ni a nya vuhim suŋ, suhudɔm a daŋ ni, ni yaa palli chɛbu ŋɔ ni pɔi ka ti laɣim yaha.',
      postscript: 'Ti ni laɣim karim zɔŋ ni yaha!',
      dateLabel: 'Burinya 2026',
    },
    colleagues: {
      badgeText: 'Burinya Puhigu',
      title: 'Paɣibu ni Burinya Suŋ Tuma Ni',
      message:
        'N paɣi ya pam ni tuma suŋ shɛli ti ni tum taba yuuni ŋɔ. Naawuni ti ya ni ya daŋ nima suhudoo, alaafee, ni nasara yuun’ palli shɛli din kanna ŋɔ ni.',
      postscript: 'Puhigu suŋ yi n sani na.',
      dateLabel: 'Burinya 2026',
    },
    customers: {
      badgeText: 'Paɣibu Puhigu',
      title: 'Ti Paɣi Ya Pam — Burinya Puhigu!',
      message:
        'Ti paɣi ya pam ni ya yɛda ni ya sɔŋsim yuuni ŋɔ ni. Ti suhiri ni Burinya ŋɔ mali suhudoo, suhudɔm, ni alibarika na n-ti ya ni ya daŋ nima.',
      postscript: 'Ti paɣi ya ni ti tuma ni ya saɣibu.',
      dateLabel: 'Burinya 2026',
    },
  },
};
