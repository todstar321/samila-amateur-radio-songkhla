export const defaultSectionThemes = {
  welcome: {
    id: "welcome",
    name: "หน้าต้อนรับสมาคม (Welcome Screen)",
    bgUrl: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=2000&q=80",
    opacity: 85,
    overlayType: "ocean-deep",
  },
  login: {
    id: "login",
    name: "หน้าเข้าสู่ระบบ & ลงทะเบียนเว็บไซต์ (Login Gate)",
    bgUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2000&q=80",
    opacity: 85,
    overlayType: "ocean-wave",
  },
  hero: {
    id: "hero",
    name: "หน้าแรกหลังเข้าสู่ระบบ (Home Banner)",
    bgUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2000&q=80",
    opacity: 85, // 85% opacity so the picture is vibrant and clear
    overlayType: "ocean-wave",
  },
  news: {
    id: "news",
    name: "ข่าวสารและประกาศ (News)",
    bgUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80",
    opacity: 35,
    overlayType: "ocean-light",
  },
  repeaters: {
    id: "repeaters",
    name: "สถานีทวนสัญญาณ & ความถี่",
    bgUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=2000&q=80",
    opacity: 40,
    overlayType: "ocean-deep",
  },
  services: {
    id: "services",
    name: "งานทะเบียนและบริการสมาชิก",
    bgUrl: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=2000&q=80",
    opacity: 35,
    overlayType: "ocean-light",
  },
  contact: {
    id: "contact",
    name: "ติดต่อสมาคม & ท้ายเว็บ (Footer)",
    bgUrl: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=2000&q=80",
    opacity: 55,
    overlayType: "ocean-footer",
  },
  directory: {
    id: "directory",
    name: "ทำเนียบ & ค้นหาเพื่อนสมาชิก (Member Directory)",
    bgUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80",
    opacity: 30,
    overlayType: "ocean-light",
  },
  admin: {
    id: "admin",
    name: "แผงควบคุมแอดมิน (Admin Portal)",
    bgUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2000&q=80",
    opacity: 20,
    overlayType: "ocean-admin",
  }
};

export const overlayThemes = [
  { 
    id: 'ocean-wave', 
    name: 'ประกายคลื่นสมิหลา (Samila Wave Cyan)', 
    description: 'สีฟ้าน้ำทะเลตัดน้ำเงินเข้ม ประกายคลื่นสีฟ้าครามสดชื่น',
    gradient: 'from-[#012038]/75 via-[#013a63]/50 to-[#012644]/75', 
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30',
    accentColor: '#00b4d8'
  },
  { 
    id: 'ocean-deep', 
    name: 'ฟ้าน้ำทะเลลึก (Deep Ocean Blue)', 
    description: 'สีน้ำเงินเข้มลึกดั่งห้วงสมุทร ลวดลายเส้นตัดเงียบสงบ มั่นคง',
    gradient: 'from-[#011f38]/80 via-[#013b63]/55 to-[#012644]/80', 
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
    accentColor: '#0284c7'
  },
  { 
    id: 'cyan-breeze', 
    name: 'สายลมสีฟ้าคราม (Cyan Breeze)', 
    description: 'สีฟ้าเทอร์ควอยซ์สว่าง สะท้อนเกลียวคลื่นและแสงแดดชายหาด',
    gradient: 'from-[#013554]/70 via-[#0077b6]/45 to-[#014066]/70', 
    badgeColor: 'bg-cyan-400/20 text-cyan-200 border-cyan-300/40',
    accentColor: '#38bdf8'
  },
  { 
    id: 'emerald-sea', 
    name: 'มรกตผิวน้ำทะเล (Emerald Sea Aqua)', 
    description: 'สีฟ้าน้ำทะเลเจือเขียวมรกต เหมือนน้ำทะเลฝั่งอันดามันและอ่าวไทย',
    gradient: 'from-[#012d38]/75 via-[#025b68]/50 to-[#013440]/75', 
    badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-400/30',
    accentColor: '#14b8a6'
  },
  { 
    id: 'midnight-marine', 
    name: 'น้ำเงินทะเลรัตติกาล (Midnight Marine)', 
    description: 'สีกรมท่าน้ำเงินลึก ตัดกับเส้นไฟสัญญาณวิทยุและประภาคาร',
    gradient: 'from-[#011424]/85 via-[#01233d]/60 to-[#01182b]/85', 
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30',
    accentColor: '#6366f1'
  },
  { 
    id: 'ocean-light', 
    name: 'ฟ้าน้ำทะเลใสสว่าง (Crystal Light)', 
    description: 'โทนสว่างสำหรับเนื้อหาข่าวและบริการ โปร่งสบายตา อ่านง่าย',
    gradient: 'from-sky-50/85 via-cyan-50/75 to-sky-100/85', 
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-300',
    accentColor: '#0284c7'
  },
  { 
    id: 'ocean-footer', 
    name: 'ฟ้าน้ำเงินคลื่นยามค่ำ (Ocean Footer)', 
    description: 'สำหรับส่วนท้ายและข้อมูลติดต่อ มืดสุภาพและภูมิฐาน',
    gradient: 'from-[#012a4a]/85 via-[#011f38]/85 to-[#011424]/90', 
    badgeColor: 'bg-cyan-900/40 text-cyan-200 border-cyan-700/50',
    accentColor: '#00b4d8'
  },
];

export const defaultSettings = {
  associationNameTh: "สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา",
  associationNameEn: "Samila Amateur Radio Association of Songkhla Province",
  tagline: "มิตรภาพไร้พรมแดน สื่อสารเพื่อสาธารณประโยชน์ ข่ายสำรองฉุกเฉินยามภัยพิบัติ",
  officialCallsign: "HS9AS",
  logoUrl: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=150&q=80",
  // High quality Unsplash photo of Songkhla coastal sea / transmission radio atmosphere
  heroBgUrl: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2000&q=80",
  overlayColor: "ocean-wave", // 'ocean-wave', 'ocean-deep', 'cyan-breeze', 'emerald-sea', 'midnight-marine'
  contactPhone: "093-792-5665, 074-xxx-xxx",
  contactEmail: "samila.radio.songkhla@gmail.com",
  address: "เลขที่ 5 ซอย 5 ถ.รามวิถี ต.บ่อยาง อ.เมืองสงขลา จ.สงขลา 90000",
  radioFrequencyCalling: "145.000 MHz",
  radioFrequencyRepeater: "145.6750 MHz (Dup -600 kHz / Tone 123.0 Hz)",
  radioFrequencyEmergency: "144.9000 MHz (ศูนย์ประสานงานสมิหลา)",
  // Bank Account Information for Membership Payment
  bankName: "ธนาคารกรุงไทย",
  bankAccountName: "สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา",
  bankAccountNumber: "9013394310",
  // Association President / Signee Information for Certificates
  presidentName: "นายธานี รายศิริ",
  presidentCallsign: "HS9...",
  presidentTitle: "นายกสมาคม / ผู้มีอำนาจลงนามแทน",
  // Section Themes Configurable by Admin
  sectionThemes: defaultSectionThemes,
};

export const sampleBackgrounds = [
  {
    id: "sea-samila",
    title: "หาดสมิหลา สงขลา (วิวทะเลและเกาะหนูเกาะแมว)",
    category: "ชายหาดสมิหลา",
    url: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=2000&q=80",
  },
  {
    id: "sea-waves-shore",
    title: "คลื่นน้ำทะเลสีฟ้าครามซัดชายหาดสมิหลา",
    category: "คลื่นทะเล",
    url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80",
  },
  {
    id: "deep-ocean-surface",
    title: "ผิวน้ำทะเลลึกสีน้ำเงินประกายคลื่น (Deep Ocean)",
    category: "ผิวน้ำทะเล",
    url: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=2000&q=80",
  },
  {
    id: "emerald-sea-water",
    title: "ผิวน้ำทะเลสีมรกตใส แสงแดดระยิบระยับ",
    category: "ผิวน้ำทะเล",
    url: "https://images.unsplash.com/photo-1468581264429-2548ef9eb732?auto=format&fit=crop&w=2000&q=80",
  },
  {
    id: "antenna-tower",
    title: "เสาสื่อสารและสายอากาศวิทยุสื่อสาร ชายฝั่งยามเย็น",
    category: "เสาวิทยุสื่อสาร",
    url: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=2000&q=80",
  },
  {
    id: "technology-grid",
    title: "คลื่นวิทยุและเครือข่ายดิจิทัลสีฟ้าน้ำทะเล",
    category: "ดิจิทัลเรดิโอ",
    url: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=2000&q=80",
  },
  {
    id: "mountain-station",
    title: "ยอดเขาคอหงส์/สถานีทวนสัญญาณสงขลา วิวอ่าวไทย",
    category: "สถานีเขาคอหงส์",
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2000&q=80",
  },
  {
    id: "blue-ocean-aerial",
    title: "มุมมองผืนน้ำทะเลสีฟ้าครามเวิ้งว้าง",
    category: "ผืนน้ำทะเล",
    url: "https://images.unsplash.com/photo-1439405326854-014607f694d7?auto=format&fit=crop&w=2000&q=80",
  },
];

export const mockNews = [
  {
    id: "news-1",
    isPinned: true,
    category: "ประกาศสำคัญ",
    title: "ประกาศเปิดรับสมัครและต่ออายุสมาชิกสมาคมวิทยุสมัครเล่นสมิหลา ประจำปี 2568",
    excerpt: "ขอเชิญชวนเพื่อนนักวิทยุสมัครเล่นในจังหวัดสงขลาและพื้นที่ใกล้เคียง ร่วมสมัครสมาชิกสามัญและสมาชิกตลอดชีพ เพื่อสนับสนุนกิจการวิทยุสมัครเล่นและการสื่อสารเพื่อสังคม...",
    date: "18 พ.ย. 2568",
    author: "นายทะเบียนสมาคมฯ",
    readTime: "3 นาที",
    imageUrl: "https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80",
    content: `สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา ขอประกาศเปิดรับสมัครสมาชิกใหม่และต่ออายุบัตรสมาชิกประจำปี 2568 เพื่อร่วมเป็นส่วนหนึ่งของเครือข่ายนักวิทยุสมัครเล่นที่เข้มแข็งในภาคใต้ตอนล่าง

สิทธิประโยชน์ของสมาชิก:
1. ได้รับบัตรประจำตัวสมาชิกสมาคมฯ พร้อมเลขทะเบียนสมาชิก และหนังสือรับรองสถานะการเป็นสมาชิก
2. สิทธิเข้าร่วมโครงข่ายสื่อสารฉุกเฉินและการซ้อมแผนภัยพิบัติ
3. บริการประสานงานยื่นคำขอใบอนุญาต กสทช. ต่างๆ โดยศูนย์บริการสมาคมฯ
4. สิทธิเข้าร่วมการอบรมเชิงปฏิบัติการทางเทคนิคสายอากาศและระบบวิทยุดิจิทัลฟรี

เอกสารที่ต้องใช้:
- สำเนาบัตรประจำตัวประชาชน
- สำเนาทะเบียนบ้าน
- รูปถ่ายหน้าตรงขนาด 1 นิ้ว จำนวน 1 รูป
- สำเนาบัตรพนักงานวิทยุสมัครเล่น หรือใบประกาศนียบัตร (ถ้ามี)
ผู้สนใจสามารถลงทะเบียนออนไลน์ผ่านระบบหน้าเว็บไซต์ หรือติดต่อ ณ ที่ทำการสมาคมฯ`
  },
  {
    id: "news-2",
    isPinned: false,
    category: "ข่ายฉุกเฉิน",
    title: "สมาคมฯ เตรียมความพร้อมข่ายสื่อสารสำรอง รับมือสถานการณ์อุทกภัยฤดูมรสุมภาคใต้",
    excerpt: "จัดตั้งศูนย์บัญชาการสื่อสารสำรอง ณ แหลมสมิหลา พร้อมทดสอบรีพีทเตอร์เขาคอหงส์และระบบวิทยุเคลื่อนที่เร็ว สแตนด์บายความถี่ 144.900 MHz ตลอด 24 ชม.",
    date: "15 พ.ย. 2568",
    author: "ฝ่ายกู้ภัยและสื่อสารฉุกเฉิน",
    readTime: "4 นาที",
    imageUrl: "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80",
    content: `ตามที่กรมอุตุนิยมวิทยาได้แจ้งเตือนมรสุมตะวันออกเฉียงเหนือพัดผ่านอ่าวไทยและภาคใต้ตอนล่าง สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา จึงได้เปิดศูนย์ปฏิบัติการข่ายสื่อสารสำรองยามฉุกเฉินขึ้นเพื่อประสานงานกับ ปภ.จังหวัดสงขลา และหน่วยงานกู้ชีพกู้ภัยในพื้นที่

ความถี่หลักที่ใช้ในการสแตนด์บาย:
- ความถี่ข่ายฉุกเฉินสมิหลา: 144.900 MHz (Simplex)
- สถานีทวนสัญญาณ HS9AS: 145.6750 MHz (Dup -600 kHz)
- ระบบวิทยุข่ายดิจิทัล DMR / EchoLink: ห้อง THAILAND

ขอความร่วมมือนักวิทยุสมัครเล่นทุกสถานีงดเว้นการทดลองออกอากาศสัญญาณรบกวนในความถี่ดังกล่าว`
  },
  {
    id: "news-3",
    isPinned: false,
    category: "อบรมและสอบ",
    title: "กสทช. ร่วมกับสมาคมฯ กำหนดจัดการอบรมและสอบเพื่อรับประกาศนียบัตรพนักงานวิทยุสมัครเล่นขั้นต้น จ.สงขลา",
    excerpt: "เปิดรับสมัครจำนวนจำกัด 300 ที่นั่ง สำหรับบุคคลทั่วไปที่สนใจเข้าสู่วงการวิทยุสมัครเล่น พร้อมอบรมกฎหมาย ระเบียบ และมารยาทการใช้วิทยุสื่อสารอย่างถูกต้อง",
    date: "10 พ.ย. 2568",
    author: "ฝ่ายวิชาการและอบรม",
    readTime: "2 นาที",
    imageUrl: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=80",
    content: `โอกาสดีสำหรับผู้ที่สนใจการติดต่อสื่อสารทางวิทยุ สมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา ได้รับมอบหมายจากสำนักงาน กสทช. จัดการอบรมและสอบเพื่อรับประกาศนียบัตรพนักงานวิทยุสมัครเล่นขั้นต้นประจำปี 2568 ณ หอประชุมเทศบาลนครสงขลา

กำหนดการ:
- เปิดรับสมัคร: ตั้งแต่วันนี้ - 15 ธันวาคม 2568
- วันอบรมและสอบ: วันเสาร์ที่ 10 มกราคม 2569
- ค่าสมัครสอบและอบรม: เป็นไปตามระเบียบ กสทช.

ผู้สอบผ่านจะได้รับประกาศนียบัตรเพื่อขอรับสัญญาณเรียกขาน (Callsign) สากลถูกต้องตามกฎหมาย`
  },
  {
    id: "news-4",
    isPinned: false,
    category: "กิจกรรมสมาคม",
    title: "สรุปภาพบรรยากาศ สมาคมฯ ร่วมสนับสนุนข่ายสื่อสารขบวนแห่ผ้าขึ้นธาตุและงานลากพระสงขลา",
    excerpt: "สมาชิกจิตอาสาประจำจุดประสานงานตลอดเส้นทาง เพื่อดูแลความปลอดภัยและการจราจรร่วมกับเจ้าหน้าที่ตำรวจและเทศบาลนครสงขลา สำเร็จลุล่วงด้วยดี",
    date: "5 พ.ย. 2568",
    author: "ฝ่ายประชาสัมพันธ์",
    readTime: "3 นาที",
    imageUrl: "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80",
    content: `เมื่อวันที่ 2-4 พฤศจิกายน ที่ผ่านมา คณะกรรมการและสมาชิกสมาคมวิทยุสมัครเล่นสมิหลาจังหวัดสงขลา กว่า 40 สถานี ได้ร่วมสนับสนุนการประสานงานวิทยุสื่อสารในงานประเพณีลากพระและตักบาตรเทโวประจำปีของจังหวัดสงขลา

การปฏิบัติการครั้งนี้ช่วยให้การประสานงานรถพยาบาล การจัดขบวนเรือพระ และการรายงานสภาพการจราจรเป็นไปด้วยความรวดเร็ว สมาคมฯ ขอขอบคุณสมาชิกทุกท่านที่สละเวลาและอุปกรณ์วิทยุด้วยจิตสาธารณะ`
  }
];

export const repeaterList = [
  {
    name: "สถานีทวนสัญญาณสงขลา (HS9AS)",
    location: "ยอดเขาคอหงส์ อ.หาดใหญ่ จ.สงขลา",
    tx: "145.6750 MHz",
    shift: "Dup -0.600 MHz (Rx 145.0750 MHz)",
    tone: "Tone 123.0 Hz",
    status: "ปกติ (Active 24/7)",
    coverage: "ครอบคลุมพื้นที่ อ.เมืองสงขลา, หาดใหญ่, จะนะ, นาทวี, สิงหนคร, สทิงพระ และพื้นที่อ่าวไทยตอนล่าง"
  },
  {
    name: "ข่ายสื่อสารฉุกเฉินและสาธารณภัยสมิหลา",
    location: "ศูนย์ประสานงานสมาคมฯ แหลมสมิหลา",
    tx: "144.9000 MHz",
    shift: "Simplex (ส่งตรง)",
    tone: "CSQ (ไม่มีโทน)",
    status: "สแตนด์บายพร้อมข่ายกู้ภัย",
    coverage: "ความถี่ประสานงานหลักกรณีเกิดภัยพิบัติ อุทกภัย หรือวาตภัยในเขตจังหวัดสงขลา"
  },
  {
    name: "ความถี่เรียกขานและแจ้งเหตุสากล",
    location: "ช่องประสานงานกลางประเทศไทย",
    tx: "145.0000 MHz",
    shift: "Simplex",
    tone: "CSQ",
    status: "ช่องสแตนด์บายกลาง",
    coverage: "สำหรับเรียกขานเริ่มต้นก่อนเปลี่ยนไปใช้ช่องทำงาน หรือแจ้งเหตุด่วนเหตุร้าย"
  }
];

// Initial Members List with complete attributes matching user specifications & certificate
export const initialMembersList = [
  {
    id: "mem-01",
    callsign: "E26ECG",
    username: "e26ecg",
    fullName: "ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (ผอ.โต๊ด)",
    nickname: "ผอ.โต๊ด",
    district: "หาดใหญ่",
    nameEnglish: "Acting Sub-Lt. Theepchalit Thongjun",
    citizenId: "1969900105532",
    last4Id: "5532",
    citizenIssueDate: "10/05/2569",
    citizenExpiryDate: "09/05/2579",
    phone: "093-792-5665",
    email: "Todstar321@gmail.com",
    lineId: "Todza_za",
    birthDate: "16/05/2532",
    gender: "ชาย",
    maritalStatus: "โสด",
    memberId: "369113",
    memberType: "สมาชิกสามัญ 5 ปี",
    membershipTierKey: "3",
    startDate: "16-05-2569",
    endDate: "16-05-2574",
    registeredAddress: "66 หมู่ 2 หมู่บ้านประกายทอง(ทุ่งเขียวหวาน ) ต.ควนลัง อ.หาดใหญ่ จ.สงขลา 90110",
    currentAddress: "66 หมู่ 2 หมู่บ้านประกายทอง(ทุ่งเขียวหวาน ) ต.ควนลัง อ.หาดใหญ่ จ.สงขลา 90110",
    postalCode: "90110",
    deNetworkCode: "DE 246",
    deImei: "867543029182745",
    deDeviceModel: "Spender Network Radio TC-751G",
    dePurchaseShop: "ร้านสงขลาคอมมิวนิเคชั่น แอนด์ เรดิโอ (ตัวแทนจำหน่าย Spender)",
    deSerialNumber: "SN-8823901",
    deApprovedDate: "16 พ.ย. 2569 เวลา 10:30 น.",
    deApprovedBy: "ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (ผอ.โต๊ด • E26ECG)",
    deAnswers: [
      { id: 'deviceModel', label: 'ยี่ห้อและรุ่นเครื่องวิทยุ', value: 'Spender Network Radio TC-751G' },
      { id: 'purchaseShop', label: 'ข้อมูลแจ้งเปิดระบบใช้งานเครื่อง - ซื้อจากร้าน / ตัวแทนใด', value: 'ร้านสงขลาคอมมิวนิเคชั่น แอนด์ เรดิโอ (ตัวแทนจำหน่าย Spender)' },
      { id: 'serialNumber', label: 'หมายเลขประจำเครื่อง (Serial Number / S/N)', value: 'SN-8823901' },
      { id: 'intendedUse', label: 'วัตถุประสงค์การใช้งานในโครงข่าย', value: 'ข่ายฉุกเฉินและสาธารณภัยสมาคมฯ' }
    ],
    radioStandby: "145.6750 MHz",
    blackRadios: [
      { id: 'br-1', name: 'รีพีทเตอร์ เขาคอหงส์ HS9AS', freq: '145.6750 MHz', isRepeater: true },
      { id: 'br-2', name: 'ความถี่เรียกขานกลางสมาคมฯ', freq: '145.0000 MHz', isRepeater: false }
    ],
    pocRadios: [
      { id: 'poc-1', name: 'ห้องสมาคมวิทยุสมัครเล่นสมิหลา', talkgroup: 'TG-901', approvedByAssoc: true },
      { id: 'poc-2', name: 'ข่ายฉุกเฉินและสาธารณภัยภาค 9', talkgroup: 'TG-191', approvedByAssoc: true }
    ],
    redRadios: [
      { id: 'rr-1', name: 'ช่อง 01 ข่ายเรียกขานทั่วไป', freq: '245.0000 MHz (CH 01)' },
      { id: 'rr-2', name: 'ช่อง 25 ข่ายประสานงานกู้ภัย', freq: '245.3000 MHz (CH 25)' }
    ],
    memberStatus: "ปกติ (Active)",
    role: "admin",
    isSuperAdmin: true,
    status: "อนุมัติแล้ว",
    avatar: "https://res.cloudinary.com/dx2asgfo7/image/upload/v1795508553/samila_hs9as_applications/hkndszwj3huvghfvfgdc.jpg",
    registeredDate: "16 พ.ย. 2569",
    expiryAlert: "ปกติ"
  }
];

export const demoAccounts = initialMembersList;

// Initial Direct Messages between Ham Radio Friends
export const initialDirectMessages = [
  {
    id: "msg-01",
    senderCallsign: "HS9ADM",
    senderName: "นายเกียรติศักดิ์ สมิหลาเวหา",
    senderAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
    recipientCallsign: "E26ECG",
    recipientName: "ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (ผอ.โต๊ด)",
    text: "สวัสดีครับ ผอ.โต๊ด 73 ช่วงเย็นนี้ประมาณ 19.30 น. จะมีการทดสอบสัญญาณข่ายรีพีทเตอร์เขาคอหงส์ 145.6750 MHz ฝากสแตนด์บายร่วมทดสอบด้วยนะครับ",
    timestamp: "21 พ.ย. 2569 เวลา 08:15 น.",
    isRead: false
  },
  {
    id: "msg-02",
    senderCallsign: "HS9XYZ",
    senderName: "นายวิเชียร สมิหลาภิวัฒน์",
    senderAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80",
    recipientCallsign: "E26ECG",
    recipientName: "ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (ผอ.โต๊ด)",
    text: "ผอ.โต๊ด ครับ เครื่อง Spender TC-751G เชื่อมต่อระบบเครือข่าย DE 246 เสียงคมชัดระดับ ว.16-5 มากครับ ขอบคุณคำแนะนำครับ 73",
    timestamp: "21 พ.ย. 2569 เวลา 07:45 น.",
    isRead: false
  }
];

// Default DE Form Questions Configurable by Admin
export const defaultDeQuestions = [
  {
    id: "deviceModel",
    label: "ยี่ห้อและรุ่นเครื่องวิทยุ",
    placeholder: "เช่น Spender Network Radio TC-751G, TC-1H",
    type: "text",
    required: true,
    active: true
  },
  {
    id: "purchaseShop",
    label: "ข้อมูลแจ้งเปิดระบบใช้งานเครื่อง - ซื้อจากร้าน / ตัวแทนใด (ข้อมูลที่ทาง Spender ขอมา)",
    placeholder: "เช่น ร้านสงขลาคอมมิวนิเคชั่น แอนด์ เรดิโอ, ศูนย์ Spender หาดใหญ่",
    type: "text",
    required: true,
    active: true
  },
  {
    id: "serialNumber",
    label: "หมายเลขประจำเครื่อง (Serial Number / S/N)",
    placeholder: "เช่น SN-8823901 (ดูหลังเครื่องหรือใบเสร็จ)",
    type: "text",
    required: false,
    active: true
  },
  {
    id: "intendedUse",
    label: "วัตถุประสงค์การใช้งานในโครงข่าย DE",
    placeholder: "เช่น ข่ายกู้ภัยฉุกเฉิน, ประสานงานสมาคมฯ, ช่วยเหลือประชาชน",
    type: "text",
    required: false,
    active: true
  }
];

// Mock list of initial DE Network Requests
export const initialDeRequests = [
  {
    id: "de-req-01",
    callsign: "E26ECG",
    fullName: "ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (ผอ.โต๊ด)",
    imei: "867543029182745",
    deviceModel: "Spender Network Radio TC-751G",
    purchaseShop: "ร้านสงขลาคอมมิวนิเคชั่น แอนด์ เรดิโอ (ตัวแทน Spender)",
    serialNumber: "SN-8823901",
    phone: "093-792-5665",
    email: "theepchalit@email.com",
    qthProvince: "สงขลา",
    assignedDeCode: "DE 246",
    status: "อนุมัติแล้ว",
    approvedDate: "16 พ.ย. 2569 เวลา 10:30 น.",
    approvedBy: "HS9ADM นายเกียรติศักดิ์ สมิหลาเวหา (แอดมินสมาคมฯ)",
    requestedDate: "16 พ.ย. 2569 10:30 น.",
    questionSnapshots: [
      { id: "deviceModel", label: "ยี่ห้อและรุ่นเครื่องวิทยุ", value: "Spender Network Radio TC-751G" },
      { id: "purchaseShop", label: "ข้อมูลแจ้งเปิดระบบใช้งานเครื่อง - ซื้อจากร้าน / ตัวแทนใด (ข้อมูลที่ทาง Spender ขอมา)", value: "ร้านสงขลาคอมมิวนิเคชั่น แอนด์ เรดิโอ (ตัวแทน Spender)" },
      { id: "serialNumber", label: "หมายเลขประจำเครื่อง (Serial Number / S/N)", value: "SN-8823901" },
      { id: "intendedUse", label: "วัตถุประสงค์การใช้งานในโครงข่าย DE", value: "ข่ายกู้ภัยและประสานงานสมาคมฯ" }
    ]
  },
  {
    id: "de-req-02",
    callsign: "HS9XYZ",
    fullName: "นายวิเชียร สมิหลาภิวัฒน์",
    imei: "867543029199150",
    deviceModel: "Spender TC-1H POC",
    purchaseShop: "ศูนย์ Spender สาขาหาดใหญ่",
    serialNumber: "SN-7721092",
    phone: "084-555-7890",
    email: "wichian@songkhla.org",
    qthProvince: "สงขลา",
    assignedDeCode: "DE 150",
    status: "อนุมัติแล้ว",
    approvedDate: "18 พ.ย. 2569 เวลา 14:15 น.",
    approvedBy: "E26ECG ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (แอดมินหลัก)",
    requestedDate: "18 พ.ย. 2569 14:15 น.",
    questionSnapshots: [
      { id: "deviceModel", label: "ยี่ห้อและรุ่นเครื่องวิทยุ", value: "Spender TC-1H POC" },
      { id: "purchaseShop", label: "ข้อมูลแจ้งเปิดระบบใช้งานเครื่อง - ซื้อจากร้าน / ตัวแทนใด (ข้อมูลที่ทาง Spender ขอมา)", value: "ศูนย์ Spender สาขาหาดใหญ่" }
    ]
  },
  {
    id: "de-req-03",
    callsign: "E24ABC",
    fullName: "นางสาวศิริพร หาดใหญ่",
    imei: "867543029177341",
    deviceModel: "Spender Network Radio TC-751G",
    purchaseShop: "ร้านสมิหลา สื่อสารโทรคมนาคม อ.เมืองสงขลา",
    serialNumber: "SN-9912044",
    phone: "086-123-4567",
    email: "siriporn.hdy@yahoo.com",
    qthProvince: "สงขลา (อ.หาดใหญ่)",
    assignedDeCode: "",
    status: "รอตรวจสอบ",
    requestedDate: "19 พ.ย. 2569 09:20 น.",
    questionSnapshots: [
      { id: "deviceModel", label: "ยี่ห้อและรุ่นเครื่องวิทยุ", value: "Spender Network Radio TC-751G" },
      { id: "purchaseShop", label: "ข้อมูลแจ้งเปิดระบบใช้งานเครื่อง - ซื้อจากร้าน / ตัวแทนใด (ข้อมูลที่ทาง Spender ขอมา)", value: "ร้านสมิหลา สื่อสารโทรคมนาคม อ.เมืองสงขลา" },
      { id: "serialNumber", label: "หมายเลขประจำเครื่อง (Serial Number / S/N)", value: "SN-9912044" },
      { id: "intendedUse", label: "วัตถุประสงค์การใช้งานในโครงข่าย DE", value: "ประสานงานช่วยเหลือน้ำท่วมภาคใต้" }
    ]
  }
];
