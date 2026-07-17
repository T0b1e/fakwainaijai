'use client'

import { createContext, useContext, useEffect, useState } from 'react'

export type Lang = 'th' | 'en'

const th = {
  nav: {
    howto: 'วิธีใช้งาน',
    about: 'เกี่ยวกับเรา',
    contact: 'ติดต่อเรา',
  },
  footer: {
    madeBy: 'สร้างโดย',
  },
  theme: {
    toggleAria: 'สลับธีมสว่าง/มืด',
    toggleTitle: 'สลับธีม',
  },
  lang: {
    toggleAria: 'เปลี่ยนภาษา',
  },
  common: {
    backHome: 'กลับหน้าหลัก',
    cancel: 'ยกเลิก',
    close: 'ปิด',
    you: 'คุณ',
  },
  home: {
    tagline: 'ฝากไว้ในใจ',
    painTitle: 'เคยเจอปัญหานี้ไหม?',
    painBodyPre: 'ต้องไปปริ้นเอกสาร แต่ต้องล็อกอิน Google Drive หรือ LINE บนคอมร้านที่ไม่รู้จัก แล้วก็ ',
    painBodyHighlight: 'ลืม logout',
    painBodyPost: ' ออก...',
    painNote: 'ข้อมูลส่วนตัวอาจรั่วไหลได้ง่ายมาก',
    monitorLoginText: 'ล็อกอินอีเมลบนคอมร้านปริ้น',
    monitorLoggedInText: 'เข้าระบบแล้ว เห็นอีเมลทั้งหมด',
    monitorWalkAwayText: 'ปริ้นเสร็จ รีบเดินออกจากร้าน',
    monitorForgotText: 'ลืม Logout! คนต่อไปเห็นอีเมลเราหมด',
    solutionTitle: 'Features',
    feature1: 'อัปโหลดไฟล์และรับรหัส 6 หลัก — ไม่ต้องมีบัญชี',
    feature2: 'ที่ร้านปริ้น กรอกรหัสเพื่อดึงไฟล์ได้เลย',
    feature3: 'ไม่ต้องล็อกอินบัญชีส่วนตัวบนคอมสาธารณะ',
    feature4: 'พื้นที่สูงสุด 25 GB · รองรับหลายคนเข้าถึงพร้อมกัน',
    create: 'สร้างห้องใหม่',
    createNow: 'สร้างห้องเลย',
    join: 'เข้าร่วมด้วยรหัส',
    howItWorksTitle: 'ห้องทำงานยังไง',
    howItWorksStep1Title: 'สร้างห้อง',
    howItWorksStep1Text: 'อัปโหลดไฟล์ ระบบสร้างรหัส 6 หลักให้ทันที',
    howItWorksStep2Title: 'ไฟล์ถูกเก็บไว้ชั่วคราว',
    howItWorksStep2Text: 'ระหว่างนี้ไฟล์ถูกส่งผ่านการเชื่อมต่อที่เข้ารหัส (HTTPS) และเก็บไว้ในที่จัดเก็บส่วนตัวที่เดายากมาก รอให้ดึงไปใช้',
    howItWorksStep3Title: 'ลบทิ้งอัตโนมัติ',
    howItWorksStep3Text: 'เมื่อครบ 24 ชั่วโมง ห้องและไฟล์ทั้งหมดจะถูกลบถาวร',
  },
  create: {
    title: 'สร้างห้องใหม่ 🏠',
    subtitle: 'รหัส 6 หลักจะถูกสร้างให้โดยอัตโนมัติ',
    nameLabel: 'ชื่อของคุณ',
    namePlaceholder: 'เช่น โม, ต๊อบ, เควิน, เมซซี่, ซาล่า, เนย์มาร์, กักโป, R9, CR7...',
    nameError: 'กรุณาใส่ชื่อของคุณก่อนนะ',
    roomNameLabel: 'ชื่อห้อง',
    roomNameOptional: '(ไม่บังคับ)',
    roomNamePlaceholder: 'ปล่อยว่างไว้เพื่อสุ่มชื่อห้องให้',
    createError: 'สร้างห้องไม่สำเร็จ กรุณาลองใหม่',
    submit: 'สร้างห้อง',
    next: 'ถัดไป →',
    back: '← กลับ',
    pinRevealTitle: 'ห้องของคุณพร้อมแล้ว 🎉',
    pinRevealSubtitle: 'นี่คือรหัสห้องของคุณ',
    enterRoom: 'เข้าห้อง →',
    copyCode: 'คัดลอกรหัส',
    codeCopied: 'คัดลอกแล้ว!',
  },
  auth: {
    setupTitle: 'ตั้งค่าการเข้าห้อง 🔐',
    setupSubtitle: 'เลือกวิธีที่เพื่อนต้องใช้ยืนยันตัวก่อนเข้าห้อง',
    noLock: 'ไม่ล็อกห้อง',
    random: 'สุ่ม',
    clear: 'ล้างค่า',
    answerMissing: 'กรุณาตั้งคำตอบสำหรับล็อกห้องก่อนนะ',
    code6Invalid: 'รหัสต้องเป็นตัวเลข 6 หลัก',
    questionMissing: 'กรุณาตั้งคำถามของคุณก่อนนะ',
    questionPlaceholder: 'คำถามของคุณ เช่น แมวตัวแรกของฉันชื่ออะไร?',
    passwordRememberHint: 'จำรหัสผ่านนี้ไว้ดี ๆ นะ — รหัสผ่านจะถูกเข้ารหัสทันทีที่สร้างห้อง ไม่สามารถดูย้อนหลังหรือกู้คืนได้ภายหลัง',
    settingsBtn: 'ตั้งค่าห้อง',
    settingsTitle: 'ตั้งค่าห้อง ⚙️',
    settingsLockMethod: 'วิธีล็อกห้อง',
    settingsNoLock: 'ห้องนี้ไม่ได้ล็อกไว้ ใครมีรหัสห้องก็เข้าได้เลย',
    settingsQuestion: 'คำถาม',
    settingsAnswer: 'คำตอบที่ตั้งไว้',
    settingsPasswordHidden: 'รหัสผ่านถูกเข้ารหัสไว้ตั้งแต่สร้างห้อง ไม่สามารถดูย้อนหลังได้ — ถ้าลืม ต้องปิดห้องแล้วสร้างใหม่',
    methods: {
      code6: { label: 'รหัส 6 หลัก', hint: 'ตั้งตัวเลข 6 หลักสำหรับเข้าห้อง', placeholder: 'เช่น 482915', prompt: 'ใส่รหัส 6 หลักของห้องนี้' },
      phrase: { label: 'วลีลับ', hint: 'ตั้งวลีหรือประโยคลับที่รู้กันเฉพาะกลุ่ม', placeholder: 'เช่น หมาชอบกินไก่ทอด', prompt: 'ใส่วลีลับของห้องนี้' },
      password: { label: 'รหัสผ่าน', hint: 'ตั้งรหัสผ่าน (ตัวพิมพ์เล็ก-ใหญ่มีผล)', placeholder: 'รหัสผ่าน', prompt: 'ใส่รหัสผ่านของห้องนี้' },
      birthday: { label: 'วันเกิดคนสร้าง', hint: 'ใช้วันเกิดของโฮสต์เป็นกุญแจเข้าห้อง', placeholder: '', prompt: 'วันเกิดของโฮสต์คือวันไหน?' },
      color: { label: 'สีที่ชอบ', hint: 'ใช้สีโปรดของโฮสต์เป็นคำตอบ', placeholder: 'เช่น ฟ้า, เขียว, ม่วง', prompt: 'สีที่โฮสต์ชอบคือสีอะไร?' },
      custom: { label: 'คำถามของฉันเอง', hint: 'ตั้งคำถามและคำตอบเอง', placeholder: 'คำตอบ', prompt: 'ตอบคำถามของโฮสต์' },
    },
    gateTitle: 'ห้องนี้ถูกล็อก 🔒',
    gateSubtitle: (pin: string) => `ห้อง ${pin} ต้องยืนยันตัวก่อนเข้า`,
    gateSubmit: 'ยืนยัน',
    wrongAnswer: 'คำตอบไม่ถูกต้อง ลองอีกครั้งนะ',
    lockedBadge: 'ล็อกอยู่',
  },
  storage: {
    cloud: 'คลาวด์',
    local: 'ในเครื่อง',
    usage: (used: string, limit: string) => `พื้นที่คลาวด์ ${used} / ${limit}`,
    checking: 'กำลังตรวจสอบพื้นที่...',
    cloudOff: 'คลาวด์ยังไม่พร้อมใช้งาน ไฟล์จะถูกเก็บไว้ในเครื่องแทน',
    cloudFullFallback: 'พื้นที่คลาวด์เต็มแล้ว ไฟล์ถูกเก็บไว้ในเครื่องแทน',
    uploadFailedFallback: 'อัปโหลดขึ้นคลาวด์ไม่สำเร็จ ไฟล์ถูกเก็บไว้ในเครื่องแทน',
    localSaveFailed: (name: string) => `เก็บไฟล์ ${name} ไม่สำเร็จ`,
  },
  join: {
    title: 'เข้าร่วมห้อง 🚪',
    subtitle: 'ใส่ชื่อและรหัส 6 หลักที่ได้รับมา',
    pinLabel: 'รหัสห้อง',
    pinIncomplete: 'กรุณาใส่รหัส 6 หลักให้ครบ',
    roomNotFound: 'ไม่พบห้องนี้ ลองเช็กรหัสอีกครั้งนะ',
    submit: 'เข้าร่วมห้อง',
    inviteExpired: 'ลิงก์เชิญนี้หมดอายุหรือไม่ถูกต้อง ลองขอลิงก์ใหม่จากโฮสต์',
  },
  room: {
    expired: 'หมดอายุแล้ว',
    timeLeftHM: (h: number, m: number) => `เหลือ ${h}ช ${m}น`,
    timeLeftM: (m: number) => `เหลือ ${m} นาที`,
    download: 'ดาวน์โหลด',
    deleteFile: 'ลบไฟล์',
    copyPin: 'แตะเพื่อคัดลอกรหัส',
    copyInviteLink: 'คัดลอกลิงก์เชิญ',
    inviteLinkCopied: 'คัดลอกลิงก์แล้ว',
    inviteLinkFailed: 'สร้างลิงก์เชิญไม่สำเร็จ กรุณาลองใหม่',
    showQr: 'แสดง QR โค้ด',
    qrTitle: 'สแกนเพื่อเข้าร่วมห้อง',
    qrSubtitle: 'ให้เพื่อนสแกน QR นี้ด้วยกล้องมือถือเพื่อเข้าร่วมห้องทันที',
    host: 'โฮสต์',
    leave: 'ออกจากห้อง',
    members: 'สมาชิก',
    refresh: 'รีเฟรช',
    kick: 'เตะออก',
    filesTitle: 'ไฟล์ทั้งหมด',
    filesCount: (n: number) => `(${n} ไฟล์)`,
    expiryNote: 'ไฟล์จะหมดอายุใน 24 ชั่วโมง',
    uploading: 'กำลังอัปโหลด...',
    addFile: 'เพิ่มไฟล์',
    emptyTap: 'แตะเพื่อเพิ่มไฟล์',
    emptyNote: 'ไฟล์ถูกเก็บในเครื่องและหมดอายุใน 24 ชั่วโมง',
    notFound: 'ไม่พบห้องนี้',
    fileMissing: 'ไม่พบไฟล์ในพื้นที่จัดเก็บ อาจถูกลบไปแล้ว',
    leaveTitleHost: 'ปิดห้อง?',
    leaveTitleGuest: 'ออกจากห้อง?',
    leaveBodyHost: 'เป็นโฮสต์ การออกจะปิดห้องและลบไฟล์ทั้งหมดออก',
    leaveBodyGuest: (pin: string) => `คุณจะออกจากห้อง ${pin} แต่ยังสามารถกลับมาได้ด้วยรหัสเดิม`,
    closeRoom: 'ปิดห้อง',
    leaveConfirm: 'ออก',
    kickTitle: 'เตะสมาชิกออก?',
    kickBodyPre: 'ต้องการนำ ',
    kickBodyPost: ' ออกจากห้องใช่ไหม?',
  },
  about: {
    title: 'เกี่ยวกับเรา',
    p1: 'fakwainaijai เป็นเครื่องมือฝากไฟล์ชั่วคราวสำหรับคนที่ต้องใช้คอมพิวเตอร์สาธารณะ เช่น ร้านปริ้นเอกสาร โดยไม่ต้องล็อกอินบัญชีส่วนตัวใด ๆ',
    p2: 'เราสร้างเครื่องมือนี้ขึ้นมาเพราะเชื่อว่าความเป็นส่วนตัวควรเข้าถึงได้ง่าย ไม่ต้องแลกกับความสะดวก',
  },
  contact: {
    title: 'ติดต่อเรา',
    subtitle: 'มีคำถาม ข้อเสนอแนะ หรือพบปัญหา ส่งข้อความถึงเราได้เลย',
    sent: 'ส่งข้อความเรียบร้อยแล้ว ขอบคุณที่ติดต่อเรา 🙏',
    namePlaceholder: 'ชื่อของคุณ',
    emailPlaceholder: 'อีเมลของคุณ',
    messagePlaceholder: 'ข้อความของคุณ',
    sending: 'กำลังส่ง...',
    send: 'ส่งข้อความ',
    sendError: 'ส่งข้อความไม่สำเร็จ กรุณาลองใหม่',
  },
  helper: {
    title: 'วิธีใช้งาน',
    subtitle: 'ใช้งานง่าย ไม่กี่ขั้นตอน',
    steps: [
      { icon: '🔒', title: 'สร้างห้อง', text: 'อัปโหลดไฟล์แล้วรับรหัสห้อง 6 หลัก ไม่ต้องสมัครสมาชิก' },
      { icon: '🔑', title: 'แชร์รหัส', text: 'ส่งรหัสให้คนที่ต้องการเข้าถึงไฟล์ ผ่านช่องทางไหนก็ได้' },
      { icon: '🖨️', title: 'เข้าร่วมห้อง', text: 'อีกฝั่งกรอกรหัสที่หน้า "เข้าร่วมด้วยรหัส" เพื่อดึงไฟล์ไปใช้งาน' },
      { icon: '🗑️', title: 'ห้องหมดอายุอัตโนมัติ', text: 'ไฟล์และห้องจะถูกลบทิ้งเมื่อครบกำหนด เพื่อความปลอดภัยของคุณ' },
    ],
  },
  notFound: {
    title: 'ไม่พบหน้านี้',
    subtitle: 'หน้าที่คุณกำลังมองหาอาจถูกย้ายหรือไม่มีอยู่',
  },
  tos: {
    label: 'ฉันได้อ่านและยอมรับ',
    linkText: 'ข้อตกลงการใช้งาน',
    required: 'กรุณายอมรับข้อตกลงการใช้งานก่อนดำเนินการต่อ',
    title: 'ข้อตกลงการใช้งาน',
    points: [
      'บริการนี้ให้ "ตามสภาพ" (as is) โดยไม่รับประกันความพร้อมใช้งานหรือความถูกต้องใด ๆ ผู้ใช้เป็นผู้รับความเสี่ยงเองในการใช้งาน',
      'ไฟล์และห้องจะถูกลบถาวรโดยอัตโนมัติภายใน 24 ชั่วโมง ผู้ให้บริการไม่มีหน้าที่สำรองหรือกู้คืนข้อมูลให้',
      'ไฟล์ถูกส่งผ่านการเชื่อมต่อที่เข้ารหัส (HTTPS) และเก็บไว้ในที่จัดเก็บส่วนตัวที่ไม่เปิดให้เข้าถึงแบบสาธารณะ อย่างไรก็ตาม บริการนี้ไม่ได้เข้ารหัสไฟล์แบบ end-to-end จึงไม่สามารถรับประกันได้ว่าจะไม่มีผู้ใดเข้าถึงไฟล์ได้เลยในทุกกรณี',
      'ห้ามอัปโหลดหรือแชร์เนื้อหาที่ผิดกฎหมาย ละเมิดลิขสิทธิ์ หรือสร้างความเสียหายต่อผู้อื่น ผู้ใช้เป็นผู้รับผิดชอบต่อเนื้อหาที่ตนอัปโหลดแต่เพียงผู้เดียว',
      'รหัสห้องเปรียบเสมือนกุญแจ ผู้ใดก็ตามที่ได้รับรหัสสามารถเข้าถึงไฟล์ในห้องได้ ผู้ใช้ต้องระมัดระวังในการแชร์รหัสด้วยตนเอง',
      'ผู้ให้บริการไม่รับผิดชอบต่อความเสียหาย การสูญหาย หรือการรั่วไหลของข้อมูลใด ๆ ที่เกิดจากการใช้งานบริการนี้ ไม่ว่าทางตรงหรือทางอ้อม',
      'ผู้ให้บริการสงวนสิทธิ์ในการลบเนื้อหาหรือปิดห้องที่ละเมิดข้อตกลงนี้โดยไม่ต้องแจ้งล่วงหน้า',
    ],
    close: 'ปิด',
  },
}

export type Messages = typeof th

const en: Messages = {
  nav: {
    howto: 'How it works',
    about: 'About',
    contact: 'Contact',
  },
  footer: {
    madeBy: 'made by',
  },
  theme: {
    toggleAria: 'Toggle light/dark theme',
    toggleTitle: 'Toggle theme',
  },
  lang: {
    toggleAria: 'Switch language',
  },
  common: {
    backHome: 'Back to home',
    cancel: 'Cancel',
    close: 'Close',
    you: 'You',
  },
  home: {
    tagline: 'Leave it in good hands',
    painTitle: 'Ever run into this?',
    painBodyPre: 'You need to print a document, but you have to log in to Google Drive or LINE on an unfamiliar shop computer — and then you ',
    painBodyHighlight: 'forget to log out',
    painBodyPost: '...',
    painNote: 'Your personal data can leak far too easily.',
    monitorLoginText: 'Logging into email on a shop PC',
    monitorLoggedInText: 'Logged in — inbox wide open',
    monitorWalkAwayText: 'Prints done, rushing off',
    monitorForgotText: 'Forgot to log out! Next person sees it all',
    solutionTitle: 'Features',
    feature1: 'Upload files and get a 6-digit code — no account needed',
    feature2: 'At the print shop, just enter the code to grab your files',
    feature3: 'Never log in to personal accounts on a public computer',
    feature4: 'Up to 25 GB of space · multiple people can access at once',
    create: 'Create a room',
    createNow: 'Create a room noww !!',
    join: 'Join with a code',
    howItWorksTitle: 'How a room works',
    howItWorksStep1Title: 'Create a room',
    howItWorksStep1Text: 'Upload your files and get a 6-digit code instantly',
    howItWorksStep2Title: 'Files sit temporarily',
    howItWorksStep2Text: 'While waiting, files travel over an encrypted connection (HTTPS) and sit in private storage at an address that\'s practically impossible to guess',
    howItWorksStep3Title: 'Deleted automatically',
    howItWorksStep3Text: 'After 24 hours, the room and all files are permanently erased',
  },
  create: {
    title: 'Create a room 🏠',
    subtitle: 'A 6-digit code will be generated automatically',
    nameLabel: 'Your name',
    namePlaceholder: 'e.g. Arm, Min, Best...',
    nameError: 'Please enter your name first',
    roomNameLabel: 'Room name',
    roomNameOptional: '(optional)',
    roomNamePlaceholder: 'Leave blank for a random name',
    createError: 'Failed to create the room — please try again',
    submit: 'Create room',
    next: 'Next →',
    back: '← Back',
    pinRevealTitle: 'Your room is ready 🎉',
    pinRevealSubtitle: 'Here is your room code',
    enterRoom: 'Enter room →',
    copyCode: 'Copy code',
    codeCopied: 'Copied!',
  },
  auth: {
    setupTitle: 'Room access 🔐',
    setupSubtitle: 'Choose how friends must verify themselves before entering',
    noLock: 'No lock',
    random: 'Random',
    clear: 'Clear',
    answerMissing: 'Please set an answer for the room lock first',
    code6Invalid: 'The code must be 6 digits',
    questionMissing: 'Please write your question first',
    questionPlaceholder: 'Your question, e.g. What was my first cat\'s name?',
    passwordRememberHint: 'Remember this password well — it\'s hashed the moment the room is created, so it can never be viewed or recovered afterward.',
    settingsBtn: 'Room settings',
    settingsTitle: 'Room settings ⚙️',
    settingsLockMethod: 'Lock method',
    settingsNoLock: 'This room is not locked — anyone with the room code can enter.',
    settingsQuestion: 'Question',
    settingsAnswer: 'Saved answer',
    settingsPasswordHidden: 'The password was hashed at creation and can never be viewed again — if it\'s forgotten, close the room and create a new one.',
    methods: {
      code6: { label: '6-digit code', hint: 'Set a 6-digit number to enter the room', placeholder: 'e.g. 482915', prompt: 'Enter this room\'s 6-digit code' },
      phrase: { label: 'Secret phrase', hint: 'Set a phrase only your group knows', placeholder: 'e.g. the dog loves fried chicken', prompt: 'Enter this room\'s secret phrase' },
      password: { label: 'Password', hint: 'Set a password (case-sensitive)', placeholder: 'Password', prompt: 'Enter this room\'s password' },
      birthday: { label: 'Birthday', hint: 'Use the host\'s birthday as the key', placeholder: '', prompt: 'What is the host\'s birthday?' },
      color: { label: 'Favorite color', hint: 'Use the host\'s favorite color as the answer', placeholder: 'e.g. blue, green, purple', prompt: 'What is the host\'s favorite color?' },
      custom: { label: 'My own question', hint: 'Write your own question and answer', placeholder: 'Answer', prompt: 'Answer the host\'s question' },
    },
    gateTitle: 'This room is locked 🔒',
    gateSubtitle: (pin: string) => `Room ${pin} requires verification to enter`,
    gateSubmit: 'Verify',
    wrongAnswer: 'Wrong answer — try again',
    lockedBadge: 'Locked',
  },
  storage: {
    cloud: 'Cloud',
    local: 'On device',
    usage: (used: string, limit: string) => `Cloud storage ${used} / ${limit}`,
    checking: 'Checking storage...',
    cloudOff: 'Cloud storage is unavailable — files will be kept on this device instead',
    cloudFullFallback: 'Cloud storage is full — files were kept on this device instead',
    uploadFailedFallback: 'Cloud upload failed — files were kept on this device instead',
    localSaveFailed: (name: string) => `Failed to store ${name}`,
  },
  join: {
    title: 'Join a room 🚪',
    subtitle: 'Enter your name and the 6-digit code you received',
    pinLabel: 'Room code',
    pinIncomplete: 'Please enter all 6 digits',
    roomNotFound: 'Room not found — double-check the code',
    inviteExpired: 'This invite link expired or is invalid — ask the host for a new one',
    submit: 'Join room',
  },
  room: {
    expired: 'Expired',
    timeLeftHM: (h: number, m: number) => `${h}h ${m}m left`,
    timeLeftM: (m: number) => `${m} min left`,
    download: 'Download',
    deleteFile: 'Delete file',
    copyPin: 'Tap to copy code',
    copyInviteLink: 'Copy invite link',
    inviteLinkCopied: 'Link copied',
    inviteLinkFailed: 'Could not create the invite link — please try again',
    showQr: 'Show QR code',
    qrTitle: 'Scan to join the room',
    qrSubtitle: 'Have your friend scan this QR code with their phone camera to join instantly.',
    host: 'Host',
    leave: 'Leave room',
    members: 'Members',
    refresh: 'Refresh',
    kick: 'Kick out',
    filesTitle: 'All files',
    filesCount: (n: number) => `(${n} file${n === 1 ? '' : 's'})`,
    expiryNote: 'Files expire in 24 hours',
    uploading: 'Uploading...',
    addFile: 'Add files',
    emptyTap: 'Tap to add files',
    emptyNote: 'Files are stored on this device and expire in 24 hours',
    notFound: 'Room not found',
    fileMissing: 'File not found in storage — it may have been deleted',
    leaveTitleHost: 'Close room?',
    leaveTitleGuest: 'Leave room?',
    leaveBodyHost: 'You are the host — leaving will close the room and delete all files.',
    leaveBodyGuest: (pin: string) => `You will leave room ${pin}, but you can rejoin with the same code.`,
    closeRoom: 'Close room',
    leaveConfirm: 'Leave',
    kickTitle: 'Kick member?',
    kickBodyPre: 'Remove ',
    kickBodyPost: ' from the room?',
  },
  about: {
    title: 'About us',
    p1: 'fakwainaijai is a temporary file drop for people who need to use public computers — like print shops — without logging in to any personal account.',
    p2: 'We built this because we believe privacy should be easy to have, without trading away convenience.',
  },
  contact: {
    title: 'Contact us',
    subtitle: 'Questions, suggestions, or found a problem? Send us a message.',
    sent: 'Message sent — thanks for reaching out 🙏',
    namePlaceholder: 'Your name',
    emailPlaceholder: 'Your email',
    messagePlaceholder: 'Your message',
    sending: 'Sending...',
    send: 'Send message',
    sendError: 'Failed to send — please try again',
  },
  helper: {
    title: 'How it works',
    subtitle: 'Simple, in just a few steps',
    steps: [
      { icon: '🔒', title: 'Create a room', text: 'Upload files and get a 6-digit room code — no sign-up required' },
      { icon: '🔑', title: 'Share the code', text: 'Send the code to whoever needs the files, through any channel' },
      { icon: '🖨️', title: 'Join the room', text: 'They enter the code on the "Join with a code" page to grab the files' },
      { icon: '🗑️', title: 'Rooms expire automatically', text: 'Files and rooms are deleted when time is up, for your safety' },
    ],
  },
  notFound: {
    title: 'Page not found',
    subtitle: 'The page you are looking for may have been moved or no longer exists',
  },
  tos: {
    label: 'I have read and agree to the',
    linkText: 'Terms of Use',
    required: 'Please agree to the Terms of Use before continuing',
    title: 'Terms of Use',
    points: [
      'This service is provided "as is", with no guarantee of availability or accuracy. You use it entirely at your own risk.',
      'Files and rooms are permanently deleted automatically within 24 hours. The provider has no obligation to back up or recover any data.',
      'Files travel over an encrypted connection (HTTPS) and are stored in private storage that is not publicly listed or browsable. This service does not use end-to-end file encryption, so it cannot guarantee that no one is ever able to access a file under any circumstances.',
      'You may not upload or share content that is illegal, infringes copyright, or harms others. You are solely responsible for any content you upload.',
      'A room code acts like a key — anyone who has it can access the files in that room. You are responsible for how you share it.',
      'The provider is not liable for any damage, loss, or leak of data arising from use of this service, whether direct or indirect.',
      'The provider reserves the right to remove content or close rooms that violate these terms, without prior notice.',
    ],
    close: 'Close',
  },
}

const messages: Record<Lang, Messages> = { th, en }

const LanguageContext = createContext<{
  lang: Lang
  setLang: (lang: Lang) => void
  t: Messages
}>({ lang: 'th', setLang: () => {}, t: th })

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('th')

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lang')
      if (saved === 'th' || saved === 'en') setLangState(saved)
    } catch {}
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  function setLang(next: Lang) {
    setLangState(next)
    try {
      localStorage.setItem('lang', next)
    } catch {}
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: messages[lang] }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLang() {
  return useContext(LanguageContext)
}
