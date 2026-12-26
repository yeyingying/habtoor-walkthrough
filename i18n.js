/* 界面语言：源文字是中文，显示时译成英文（默认）或阿拉伯文。页面上的文字节点和 title / aria-label / alt 都在这里统一翻译。 */
(function () {
  'use strict';
  var D = [
    // ---- 新界面、和网站互通
    ['下单这一套', 'Order this set', 'اطلب هذا الطقم'], ['整套家具，含运费', 'Complete set, shipping included', 'الطقم كاملاً مع الشحن'], ['含地毯、电视和运费，装饰另选', 'Rugs, TV and shipping included. Décor is optional', 'يشمل السجاد والتلفاز والشحن. الديكور اختياري'], ['奶油 · 洞石', 'Cream & Travertine', 'كريمي وترافرتين'], ['灰褐 · 马鞍棕', 'Greige & Cognac', 'رمادي دافئ وكونياك'], ['柔和弧线', 'Soft Curve', 'منحنيات ناعمة'], ['白大理石 · 马鞍皮', 'Marble & Saddle', 'رخام وجلد سرج'], ['炭灰 · 橡木', 'Charcoal & Oak', 'فحمي وبلوط'], ['风格', 'Look', 'النمط'], ['我的搭配', 'My set', 'طقمي'], ['小地图', 'Mini map', 'خريطة صغيرة'], ['画质', 'Picture quality', 'جودة الصورة'], ['语言', 'Language', 'اللغة'], ['操作说明', 'How to move', 'طريقة الاستخدام'], ['已换成您在网站选的搭配', 'Showing the set you chose on the website', 'يُعرض الطقم الذي اخترته في الموقع'], ['返回网站', 'Back to the website', 'العودة إلى الموقع'], ['设置', 'Settings', 'الإعدادات'],
    // ---- 生活互动（第六轮）
    ['做饭', 'Cook', 'اطبخ'], ['灶台', 'Hob', 'الموقد'], ['打开冰箱', 'Open the fridge', 'افتح الثلاجة'], ['关上冰箱', 'Close the fridge', 'أغلق الثلاجة'], ['关火', 'Turn off the hob', 'أطفئ الموقد'], ['单椅', 'Armchair', 'كرسي مفرد'], ['换台', 'Change channel', 'غيّر القناة'], ['洗手', 'Wash hands', 'اغسل يديك'], ['洗水果、洗盘子', 'Wash fruit and plates', 'اغسل الفاكهة والأطباق'], ['转动书架', 'Turn the bookshelf', 'أدر المكتبة'], ['关掉电视', 'Turn off the TV', 'أطفئ التلفاز'], ['淋浴', 'Shower', 'استحمّ'],
    // ---- 页面与工具条
    ['哈布图尔塔软装漫游', 'Furnishing Walkthrough', 'جولة الأثاث'],
    ['哈布图尔塔软装漫游 · 测试版', 'Al Habtoor Tower · Furnishing Walkthrough', 'برج الحبتور · جولة الأثاث'],
    ['▶ 电影漫游', '▶ Film tour', '▶ جولة سينمائية'], ['自动运镜走一遍，从白天到日落再到夜景', 'A guided film through the home, from daylight to sunset to night', 'جولة مصوّرة في المنزل من النهار إلى الغروب ثم الليل'],
    ['走进去', 'Walk', 'تجوّل'], ['俯瞰', 'Overview', 'نظرة عامة'], ['摆位', 'Arrange', 'ترتيب'], ['跟随', 'Follow', 'متابعة'],
    ['光线', 'Light', 'الإضاءة'], ['户型图', 'Plan', 'المخطط'], ['画质 自动', 'HD · Auto', 'الجودة · تلقائي'], ['画质 高清', 'HD · Max', 'الجودة · عالية'], ['画质 流畅', 'HD · Fast', 'الجودة · سريعة'], ['画质：自动会在掉帧时让一步；高清锁定最高画质；流畅最省电', 'Picture quality: Auto steps down only if frames drop; Max locks the best picture; Fast saves power', 'جودة الصورة: «تلقائي» يخفّض عند تباطؤ الإطارات فقط، «عالية» تثبّت أفضل صورة، «سريعة» توفّر الطاقة'], ['选配清单', 'Package list', 'قائمة الباقة'], ['关闭', 'Close', 'إغلاق'], ['选款', 'Options', 'الخيارات'],
    ['3D 漫游视图', '3D walkthrough view', 'عرض ثلاثي الأبعاد'], ['户型', 'Unit', 'الوحدة'], ['整套方案', 'Scheme', 'التصميم'], ['视角', 'View', 'طريقة العرض'],
    ['自然光线：左边夜晚，右边正午', 'Daylight: night on the left, noon on the right', 'ضوء النهار: الليل يسارًا والظهيرة يمينًا'],
    ['自然光线，从夜晚到正午', 'Daylight, from night to noon', 'ضوء النهار من الليل إلى الظهيرة'], ['关闭面板', 'Close panel', 'إغلاق اللوحة'],
    ['把家具移到想放的位置', 'Move the piece to where you want it', 'حرّك القطعة إلى المكان المطلوب'],
    ['向左转 45°', 'Rotate left 45°', 'تدوير لليسار 45°'], ['向右转 45°', 'Rotate right 45°', 'تدوير لليمين 45°'], ['放在这里', 'Place here', 'ضعها هنا'], ['取消', 'Cancel', 'إلغاء'],
    ['所选家具效果图', 'Rendering of the selected piece', 'صورة القطعة المحددة'], ['家具目录', 'Catalogue', 'الكتالوج'], ['家具分类', 'Categories', 'الفئات'], ['收起', 'Hide', 'إخفاء'],
    ['3D 视图没有加载出来', 'The 3D view did not load', 'تعذّر تحميل العرض ثلاثي الأبعاد'],
    ['需要联网加载 three.js，并且浏览器要支持 WebGL。请检查网络后刷新页面。', 'This needs an internet connection and a browser with WebGL. Check your connection and refresh the page.', 'يتطلب اتصالًا بالإنترنت ومتصفحًا يدعم WebGL. تحقق من الاتصال ثم حدّث الصفحة.'],
    ['这个浏览器没有开启 WebGL，换用 Chrome、Edge 或 Safari 打开。', 'WebGL is not enabled in this browser. Please open the page in Chrome, Edge or Safari.', 'WebGL غير مفعّل في هذا المتصفح. افتح الصفحة في Chrome أو Edge أو Safari.'],
    // ---- 互动
    ['洗澡', 'Take a shower', 'استحمّ'], ['关水', 'Turn off the water', 'أغلق الماء'], ['开水龙头', 'Turn on the tap', 'افتح الصنبور'], ['关水龙头', 'Turn off the tap', 'أغلق الصنبور'], ['使用马桶', 'Use the toilet', 'استخدم المرحاض'], ['冲水起身', 'Flush and stand up', 'اسحب السيفون وانهض'],
    ['淋浴间', 'Shower', 'الدش'], ['洗手台', 'Washbasin', 'حوض الغسيل'], ['厨房水槽', 'Kitchen sink', 'حوض المطبخ'], ['马桶', 'Toilet', 'المرحاض'],
    ['换款 · 换色', 'Change style or colour', 'تغيير الطراز أو اللون'], ['款式', 'Style', 'الطراز'], ['面料', 'Upholstery', 'القماش'], ['颜色', 'Colour', 'اللون'], ['木色', 'Wood finish', 'لون الخشب'], ['石材', 'Stone', 'الحجر'],
    ['换成别的款式，尺寸不变', 'Switch to another design; the size stays the same', 'اختر تصميمًا آخر مع بقاء المقاس كما هو'], ['恢复原款原色', 'Back to the original design and colour', 'العودة إلى التصميم واللون الأصليين'], ['换款', 'Alternative design', 'تصميم بديل'], ['同尺寸换款', 'Alternative design, same size', 'تصميم بديل بالمقاس نفسه'],
    ['圈绒', 'Bouclé', 'بوكليه'], ['粗纺', 'Tweed', 'تويد'], ['平纹布', 'Plain weave', 'نسيج سادة'], ['丝绒', 'Velvet', 'مخمل'], ['皮革', 'Leather', 'جلد'],
    ['奶白', 'Cream', 'كريمي'], ['米灰', 'Greige', 'رمادي مائل للبيج'], ['燕麦', 'Oatmeal', 'شوفاني'], ['驼色', 'Camel', 'جملي'], ['焦糖', 'Caramel', 'كراميل'], ['锈红', 'Rust', 'صدئي'], ['酒红', 'Burgundy', 'عنّابي'], ['橄榄绿', 'Olive', 'زيتوني'], ['鼠尾草绿', 'Sage', 'أخضر مريمي'], ['雾蓝', 'Dusty blue', 'أزرق ضبابي'], ['藏蓝', 'Navy', 'كحلي'], ['浅灰', 'Light grey', 'رمادي فاتح'], ['炭灰', 'Charcoal', 'فحمي'],
    ['胡桃木', 'Walnut', 'جوز'], ['橡木', 'Oak', 'بلوط'], ['浅橡木', 'Light oak', 'بلوط فاتح'], ['白蜡木', 'Ash', 'خشب الدردار'], ['乌木', 'Ebony', 'أبنوس'],
    ['雅士白', 'White marble', 'رخام أبيض'], ['灰云纹', 'Grey-veined marble', 'رخام بعروق رمادية'], ['紫罗红', 'Calacatta Viola', 'كالاكاتا فيولا'], ['米黄', 'Cream marble', 'رخام كريمي'], ['洞石', 'Travertine', 'ترافرتين'], ['深啡网', 'Dark emperador', 'إمبرادور داكن'], ['黑金', 'Black marble', 'رخام أسود'], ['熊猫白', 'Panda white', 'رخام باندا'],
    ['四位直排沙发', 'Four-seat straight sofa', 'أريكة مستقيمة بأربعة مقاعد'],
    ['圆角直排沙发', 'Straight sofa with rounded corners', 'أريكة مستقيمة بزوايا مستديرة'],
    ['马鞍棕皮沙发', 'Saddle-brown leather sofa', 'أريكة جلدية بلون بني سرجي'],
    ['橄榄色编织侧板沙发', 'Olive sofa with woven side panels', 'أريكة زيتونية بجوانب مجدولة'],
    ['卵石沙发', 'Pebble sofa', 'أريكة بشكل الحصى'],
    ['椭圆茶几', 'Oval coffee table', 'طاولة قهوة بيضاوية'],
    ['木纹方几', 'Square wood-grain coffee table', 'طاولة قهوة مربعة بنقش خشبي'],
    ['胡桃拼色茶几', 'Walnut inlay coffee table', 'طاولة قهوة من الجوز بتطعيم فاتح'],
    ['云纹长椭圆茶几', 'Long oval coffee table with a veined top', 'طاولة قهوة بيضاوية طويلة بسطح معرّق'],
    ['红橡木茶几', 'Red oak coffee table', 'طاولة قهوة من البلوط الأحمر'],
    ['炭黑门板电视柜', 'TV cabinet with charcoal doors', 'خزانة تلفاز بأبواب فحمية'],
    ['烟棕木纹电视柜', 'Smoked-brown wood TV cabinet', 'خزانة تلفاز خشبية بلون بني مدخّن'],
    ['暖褐分段门电视柜', 'Warm-brown TV cabinet with segmented doors', 'خزانة تلفاز بنية دافئة بأبواب مقسّمة'],
    ['弧形深色电视柜', 'Dark curved TV cabinet', 'خزانة تلفاز داكنة منحنية'],
    ['胡桃餐桌 + 4 椅', 'Walnut dining table + 4 chairs', 'طاولة طعام من الجوز + 4 كراسٍ'],
    ['圆角胡桃餐桌 + 4 椅', 'Rounded walnut dining table + 4 chairs', 'طاولة طعام من الجوز بزوايا مستديرة + 4 كراسٍ'],
    ['浅灰石纹餐桌 + 4 椅', 'Light-grey stone-look dining table + 4 chairs', 'طاولة طعام بسطح حجري رمادي فاتح + 4 كراسٍ'],
    ['烟草褐软床 + 床头柜', 'Tobacco-brown upholstered bed + bedside tables', 'سرير منجّد بلون بني تبغي + طاولتان جانبيتان'],
    ['高竖褶软床 + 圆柱床头柜', 'Tall channel-tufted bed + round bedside tables', 'سرير بلوح رأسي مرتفع مضلّع + طاولتان جانبيتان أسطوانيتان'],
    ['薄木框床 + 圆弧床头柜', 'Slim wood-frame bed + curved bedside tables', 'سرير بإطار خشبي رفيع + طاولتان جانبيتان منحنيتان'],
    ['高低靠包低台床 + 床头柜', 'Low platform bed with stepped cushions + bedside tables', 'سرير منخفض بوسائد متدرجة + طاولتان جانبيتان'],
    ['烟褐竖褶软床 + 床头柜', 'Smoke-brown channel-tufted bed + bedside tables', 'سرير مضلّع بلون بني دخاني + طاولتان جانبيتان'],
    ['折脚书桌 + 高背椅', 'Desk with folded-steel legs + high-back chair', 'مكتب بأرجل معدنية مطوية + كرسي بظهر مرتفع'],
    ['胡桃书桌 + 办公椅', 'Walnut desk + office chair', 'مكتب من الجوز + كرسي مكتب'],
    ['圆弧竖板书架', 'Curved-panel bookshelf', 'مكتبة بألواح منحنية'],
    ['业主供货册', 'From the owner\'s supplier catalogue', 'من كتالوج المورّد لدى المالك'],
    ['烟灰褐软包，四片靠背，方扶手，低座', 'Smoky taupe upholstery, four back cushions, square arms, low seat', 'تنجيد بلون رمادي بني دخاني، أربع وسائد للظهر، مساند مربعة ومقعد منخفض'],
    ['暖灰织物，圆角扶手，两段座面，细脚', 'Warm grey fabric, rounded arms, two-part seat, slim legs', 'قماش رمادي دافئ، مساند مستديرة، مقعد من جزأين وأرجل رفيعة'],
    ['马鞍棕色，三块坐垫，窄扶手，条纹底沿，细脚', 'Saddle brown, three seat cushions, narrow arms, striped base trim, slim legs', 'بني سرجي، ثلاث وسائد جلوس، مساند ضيقة، حافة سفلية مخططة وأرجل رفيعة'],
    ['橄榄色坐面与编织侧板，窄底脚，拼组', 'Olive seat with woven side panels, narrow feet, modular', 'مقعد زيتوني بجوانب مجدولة، أرجل ضيقة وتصميم من وحدات'],
    ['卵石状坐垫，暖石灰纹理织物', 'Pebble-shaped cushions in warm stone-grey textured fabric', 'وسائد بشكل الحصى بقماش منسوج رمادي حجري دافئ'],
    ['深色椭圆几面，银灰分叉脚', 'Dark oval top on silver-grey forked legs', 'سطح بيضاوي داكن على أرجل متفرعة رمادية فضية'],
    ['木纹拼接方几', 'Square table in pieced wood grain', 'طاولة مربعة بنقش خشبي متراكب'],
    ['胡桃色木纹面拼浅色镶片，分叉支架', 'Walnut-grain top with pale inlay on a forked base', 'سطح بنقش الجوز مع تطعيم فاتح على قاعدة متفرعة'],
    ['浅色云纹台面，黑色异形脚', 'Pale veined top on sculpted black legs', 'سطح فاتح معرّق على أرجل سوداء منحوتة'],
    ['红橡色木质外观', 'Red-oak wood finish', 'تشطيب خشبي بلون البلوط الأحمر'],
    ['炭黑门板，暖木柜壳，纤细金属脚', 'Charcoal doors, warm wood carcass, slender metal legs', 'أبواب فحمية، هيكل خشبي دافئ وأرجل معدنية نحيلة'],
    ['烟棕色木纹面，细金属脚', 'Smoked-brown wood-grain fronts, slim metal legs', 'واجهات بنقش خشبي بني مدخّن وأرجل معدنية رفيعة'],
    ['暖褐色分段门板，深色台面，细脚', 'Warm-brown segmented doors, dark top, slim legs', 'أبواب مقسّمة بلون بني دافئ، سطح داكن وأرجل رفيعة'],
    ['暗色弧形柜身，浅纹石色顶', 'Dark curved body with a pale veined stone-look top', 'هيكل داكن منحنٍ بسطح فاتح معرّق بمظهر الحجر'],
    ['白蜡木胡桃色桌面和板脚，灰色皮餐椅', 'Ash in a walnut finish for the top and slab legs; chairs in grey leather', 'سطح وأرجل لوحية من خشب الدردار بلون الجوز، وكراسٍ بجلد رمادي'],
    ['白蜡木胡桃色，圆角台面，米灰皮餐椅', 'Ash in a walnut finish with a rounded top; chairs in greige leather', 'خشب الدردار بلون الجوز وسطح بزوايا مستديرة، وكراسٍ بجلد رمادي مائل للبيج'],
    ['雪山飞狐哑光浅灰纹面，灰钛脚，黑色餐椅', 'Matt light-grey veined top, grey-titanium legs, black chairs', 'سطح معرّق رمادي فاتح غير لامع، أرجل بلون التيتانيوم الرمادي وكراسٍ سوداء'],
    ['深烟草褐双片软包床头，深色细框；两屉床头柜配浅石纹顶', 'Two-panel upholstered headboard in deep tobacco brown on a slim dark frame; two-drawer bedside tables with pale stone-look tops', 'لوح رأسي منجّد من قطعتين بلون بني تبغي داكن على إطار داكن رفيع؛ طاولتان جانبيتان بدرجين وسطح فاتح بمظهر الحجر'],
    ['浅砂色高竖褶床头，低床架；竖纹圆柱床头柜', 'Tall channel-tufted headboard in pale sand on a low frame; fluted round bedside tables', 'لوح رأسي مرتفع مضلّع بلون رملي فاتح على إطار منخفض؛ طاولتان جانبيتان أسطوانيتان مخدّدتان'],
    ['暖木色薄边框，灰织物双靠垫；深木圆弧床头柜', 'Slim warm-wood frame with two grey fabric back cushions; curved dark-wood bedside tables', 'إطار رفيع بلون خشبي دافئ مع وسادتي ظهر من قماش رمادي؛ طاولتان جانبيتان منحنيتان من خشب داكن'],
    ['高低双靠包，薄台座；灰褐筒身床头柜', 'Two stepped back cushions on a thin platform; taupe drum bedside tables', 'وسادتا ظهر متدرجتان على قاعدة رفيعة؛ طاولتان جانبيتان أسطوانيتان بلون رمادي بني'],
    ['烟褐竖褶软包床头；烟褐抽屉床头柜配细金属脚', 'Smoke-brown channel-tufted headboard; smoke-brown drawer bedside tables on slim metal legs', 'لوح رأسي مضلّع بلون بني دخاني؛ طاولتان جانبيتان بأدراج بلون بني دخاني على أرجل معدنية رفيعة'],
    ['木色桌面与斜撑，黑色折形底脚；黑色高背办公椅', 'Wood top and braces on folded black legs; black high-back office chair', 'سطح ودعامات مائلة بلون الخشب على أرجل سوداء مطوية؛ كرسي مكتب أسود بظهر مرتفع'],
    ['胡桃色桌面和细斜脚，桌边马鞍色皮带收纳；黑色软包椅', 'Walnut top on slim angled legs with a leather strap holder at the edge; black upholstered chair', 'سطح بلون الجوز على أرجل مائلة رفيعة مع حامل بحزام جلدي سرجي عند الحافة؛ كرسي منجّد أسود'],
    ['深灰褐与黄铜色分段台面，深色细框架', 'Segmented top in dark taupe and brass tones on a slim dark frame', 'سطح مقسّم بلوني الرمادي البني الداكن والنحاس الأصفر على إطار داكن رفيع'],
    ['暖木色圆弧竖板，深色错层搁板', 'Curved warm-wood uprights with staggered dark shelves', 'ألواح قائمة منحنية بلون خشبي دافئ مع رفوف داكنة متدرجة'],
    ['桌面', 'Table top', 'سطح الطاولة'],
    ['晶微石台面，洞石纹和奢石纹各三种', 'Microcrystalline stone top: three travertine looks and three luxury-stone looks', 'سطح من الحجر البلوري الدقيق: ثلاثة أشكال ترافرتين وثلاثة أشكال من الحجر الفاخر'],
    ['白洞石', 'White travertine', 'ترافرتين أبيض'],
    ['红洞石', 'Red travertine', 'ترافرتين أحمر'],
    ['灰洞石', 'Grey travertine', 'ترافرتين رمادي'],
    ['白奢石（芬迪白）', 'White luxury stone (Fendi White)', 'حجر فاخر أبيض (فندي وايت)'],
    ['黑奢石（带纹）', 'Black luxury stone, veined', 'حجر فاخر أسود معرّق'],
    ['棕奢石', 'Brown luxury stone', 'حجر فاخر بني'],
    ['桌面白洞石', 'Table top: White travertine', 'سطح الطاولة: ترافرتين أبيض'],
    ['桌面红洞石', 'Table top: Red travertine', 'سطح الطاولة: ترافرتين أحمر'],
    ['桌面灰洞石', 'Table top: Grey travertine', 'سطح الطاولة: ترافرتين رمادي'],
    ['桌面白奢石（芬迪白）', 'Table top: White luxury stone (Fendi White)', 'سطح الطاولة: حجر فاخر أبيض (فندي وايت)'],
    ['桌面黑奢石（带纹）', 'Table top: Black luxury stone, veined', 'سطح الطاولة: حجر فاخر أسود معرّق'],
    ['桌面棕奢石', 'Table top: Brown luxury stone', 'سطح الطاولة: حجر فاخر بني'],
    ['躺下', 'Lie down', 'استلقِ'], ['坐下', 'Sit', 'اجلس'], ['起身', 'Stand up', 'انهض'], ['查看', 'View', 'عرض'], ['详情', 'Details', 'التفاصيل'], ['移动', 'Move', 'تحريك'], ['转 90°', 'Rotate 90°', 'تدوير 90°'],
    ['关闭电视', 'TV off', 'أطفئ التلفاز'], ['打开电视', 'TV on', 'شغّل التلفاز'], ['关上柜门', 'Close doors', 'أغلق الأبواب'], ['打开柜门', 'Open doors', 'افتح الأبواب'], ['关灯', 'Light off', 'أطفئ الضوء'], ['开灯', 'Light on', 'أشعل الضوء'],
    ['这里在户型外面，放不下', 'That spot is outside the unit', 'هذا المكان خارج الوحدة'],
    ['点地面定位，再点“放在这里”', 'Tap the floor to position, then tap “Place here”', 'اضغط على الأرض لتحديد الموضع ثم اضغط «ضعها هنا»'],
    ['移动鼠标定位，点击放下 · R 旋转 · Esc 取消', 'Move the mouse to position, click to place · R rotate · Esc cancel', 'حرّك الفأرة لتحديد الموضع وانقر للوضع · R للتدوير · Esc للإلغاء'],
    ['在“装修模式”里可以直接拖动家具', 'In Arrange view you can drag furniture directly', 'في وضع الترتيب يمكنك سحب الأثاث مباشرة'],
    ['恢复默认摆位', 'Reset layout', 'إعادة الترتيب الافتراضي'], ['已恢复方案一的默认摆位', 'Layout reset to Scheme 1', 'تمت إعادة ترتيب التصميم 1'],
    ['复制清单', 'Copy list', 'نسخ القائمة'], ['清单已复制，可以粘贴给客户或供应商', 'List copied', 'تم نسخ القائمة'], ['没能自动复制，请手动复制下面的文字', 'Could not copy automatically. Please copy the text below.', 'تعذّر النسخ تلقائيًا، انسخ النص أدناه يدويًا.'],
    ['固定', 'Fixed item', 'عنصر ثابت'], ['固定件', 'Fixed item', 'عنصر ثابت'], ['所在的效果图', 'Rendering', 'التصميم المرئي'], ['你选的效果图，点图放大。', 'Tap the image to enlarge.', 'اضغط على الصورة للتكبير.'],
    // ---- 分类与房间
    ['沙发', 'Sofa', 'أريكة'], ['茶几', 'Coffee table', 'طاولة قهوة'], ['电视柜', 'TV cabinet', 'خزانة تلفاز'], ['餐桌椅', 'Dining set', 'طقم طعام'], ['书桌椅', 'Desk & chair', 'مكتب وكرسي'], ['床', 'Bed', 'سرير'], ['玄关台', 'Console', 'كونسول'],
    ['单椅与配件', 'Accent pieces', 'قطع مكمّلة'], ['单椅配件', 'Accent pieces', 'قطع مكمّلة'], ['床与床头柜', 'Bed & bedside tables', 'سرير وكومودينو'], ['客厅挂画', 'Living room artwork', 'لوحة غرفة المعيشة'],
    ['厨房', 'Kitchen', 'المطبخ'], ['餐区', 'Dining', 'الطعام'], ['客厅', 'Living', 'المعيشة'], ['主卧', 'Bedroom', 'غرفة النوم'], ['阳台', 'Balcony', 'الشرفة'], ['入户', 'Entry', 'المدخل'], ['书房', 'Study', 'المكتب'], ['玄关', 'Foyer', 'الردهة'],
    ['主卫', 'Ensuite', 'حمّام رئيسي'], ['客卫', 'Bathroom', 'حمّام'], ['衣帽间', 'Closet', 'غرفة الملابس'], ['走廊', 'Corridor', 'الممر'],
    ['阳台推拉门', 'Balcony sliding door', 'باب الشرفة المنزلق'], ['阳台玻璃门', 'Balcony door', 'باب الشرفة الزجاجي'],
    ['一居 · 客餐厅 3.7 × 7.5 m', 'One bedroom · living/dining 3.7 × 7.5 m', 'غرفة نوم واحدة · معيشة وطعام 3.7 × 7.5 م'],
    ['大户型 · 客餐厅 + 书房 + 主卧', 'Large unit · living/dining + study + bedroom', 'وحدة كبيرة · معيشة وطعام + مكتب + غرفة نوم'],
    // ---- 家具名称
    ['胡桃框架休闲椅', 'Walnut-frame lounge chair', 'كرسي استرخاء بهيكل جوز'], ['云景挂画', 'Cloudscape artwork', 'لوحة غيوم'], ['风景挂画', 'Landscape artwork', 'لوحة منظر طبيعي'], ['拼色肌理挂画', 'Colour-block artwork', 'لوحة ألوان متداخلة'],
    ['米色抽象挂画', 'Beige abstract artwork', 'لوحة تجريدية بيج'], ['肌理挂画', 'Textured artwork', 'لوحة بارزة الملمس'], ['水景油画', 'Waterscape painting', 'لوحة منظر مائي'],
    ['深灰低台软床 + 竖纹床头柜', 'Dark grey platform bed + fluted bedside tables', 'سرير منخفض رمادي داكن + كومودينو مضلّع'], ['奶白弧形软床 + 圆床头柜', 'Cream curved bed + round bedside tables', 'سرير منحنٍ كريمي + كومودينو دائري'],
    ['双靠包软床 + 竖纹床头柜', 'Double-cushion bed + fluted bedside tables', 'سرير بوسادتي ظهر + كومودينو مضلّع'], ['方格拉扣软床 + 圆床头柜', 'Grid-tufted bed + round bedside tables', 'سرير بتنجيد مربعات + كومودينو دائري'],
    ['石纹台面玄关台', 'Marble-top console', 'كونسول بسطح رخامي'], ['胡桃板面玄关台', 'Walnut-top console', 'كونسول بسطح جوز'],
    ['深色石纹椭圆茶几', 'Dark marble oval coffee table', 'طاولة قهوة بيضاوية من الرخام الداكن'], ['白石纹方块茶几', 'White marble block coffee table', 'طاولة قهوة مكعبة من الرخام الأبيض'],
    ['大小石几一组', 'Nesting stone coffee tables', 'طاولتا قهوة حجريتان متداخلتان'], ['洞石圆茶几', 'Round travertine coffee table', 'طاولة قهوة دائرية من الترافرتين'], ['蒲苇落地瓶', 'Pampas floor vase', 'مزهرية أرضية بعشب البامباس'],
    ['马鞍皮书桌 + 椅', 'Leather desk + chair', 'مكتب جلد + كرسي'], ['橡木圆角书桌 + 椅', 'Rounded oak desk + chair', 'مكتب بلوط بزوايا دائرية + كرسي'],
    ['椭圆餐桌 + 4 把棕皮椅', 'Oval dining table + 4 tan leather chairs', 'طاولة طعام بيضاوية + 4 كراسي جلد بني'], ['白石纹椭圆餐桌 + 4 椅', 'White marble oval dining table + 4 chairs', 'طاولة طعام بيضاوية من الرخام الأبيض + 4 كراسي'],
    ['木面椭圆餐桌 + 4 椅', 'Oval wood dining table + 4 chairs', 'طاولة طعام بيضاوية خشبية + 4 كراسي'], ['洞石长餐桌 + 4 把弧背椅', 'Travertine dining table + 4 curved-back chairs', 'طاولة طعام من الترافرتين + 4 كراسي بظهر منحنٍ'],
    ['椭圆餐桌 + 4 把布艺椅', 'Oval dining table + 4 upholstered chairs', 'طاولة طعام بيضاوية + 4 كراسي منجّدة'], ['古铜落地灯', 'Bronze floor lamp', 'مصباح أرضي برونزي'], ['橄榄树盆栽', 'Potted olive tree', 'شجرة زيتون في حوض'],
    ['藤编阳台椅', 'Rattan balcony chair', 'كرسي شرفة من الروطان'], ['藤编阳台扶手椅', 'Rattan balcony armchair', 'كرسي شرفة بذراعين من الروطان'], ['圆形阳台茶几', 'Round balcony table', 'طاولة شرفة دائرية'], ['椭圆木面阳台茶几', 'Oval wood balcony table', 'طاولة شرفة بيضاوية خشبية'],
    ['洞石展台 + 雕塑', 'Travertine plinth + sculpture', 'قاعدة ترافرتين + منحوتة'], ['灰米地毯 3.6 × 3.0', 'Greige rug 3.6 × 3.0 m', 'سجادة رمادية بيج 3.6 × 3.0 م'], ['米色地毯 3.4 × 2.3', 'Beige rug 3.4 × 2.3 m', 'سجادة بيج 3.4 × 2.3 م'], ['圆形地毯 Ø2.4', 'Round rug Ø2.4 m', 'سجادة دائرية Ø2.4 م'],
    ['米色地毯 3.4 × 2.4', 'Beige rug 3.4 × 2.4 m', 'سجادة بيج 3.4 × 2.4 م'], ['灰米地毯 3.2 × 2.4', 'Greige rug 3.2 × 2.4 m', 'سجادة رمادية بيج 3.2 × 2.4 م'], ['灰米地毯 3.4 × 2.4', 'Greige rug 3.4 × 2.4 m', 'سجادة رمادية بيج 3.4 × 2.4 م'], ['灰米地毯 3.0 × 2.0', 'Greige rug 3.0 × 2.0 m', 'سجادة رمادية بيج 3.0 × 2.0 م'], ['圆形地毯 Ø2.0', 'Round rug Ø2.0 m', 'سجادة دائرية Ø2.0 م'],
    ['客厅地毯，素色细织纹', 'Living room rug in a plain fine weave', 'سجادة غرفة المعيشة سادة بنسيج ناعم'], ['卧室地毯，素色细织纹', 'Bedroom rug in a plain fine weave', 'سجادة غرفة النوم سادة بنسيج ناعم'],
    ['通顶旋转书架', 'Floor-to-ceiling rotating bookshelf', 'رف كتب دوّار من الأرض إلى السقف'], ['绗缝矮背沙发', 'Low-back sofa with channelled seat', 'أريكة منخفضة الظهر بمقعد مضلّع'], ['平直扶手沙发', 'Straight-arm sofa', 'أريكة بمساند مستقيمة'], ['竖纹包边沙发', 'Sofa wrapped in vertical channels', 'أريكة بأطراف مضلّعة عمودياً'], ['云朵拉扣沙发', 'Cloud tufted sofa', 'أريكة سحابية مكبّسة'], ['厚垫圆角沙发', 'Deep-cushion rounded sofa', 'أريكة بزوايا مستديرة ووسائد سميكة'], ['圈绒圆扶手沙发', 'Bouclé sofa with round arms', 'أريكة بوكليه بمساند مستديرة'], ['双靠包软床 + 床头柜', 'Bed with twin back cushions + nightstands', 'سرير بوسادتي ظهر + كومودينو'], ['方格拉扣高背床 + 床头柜', 'High-back grid-tufted bed + nightstands', 'سرير بظهر عالٍ مكبّس مربعات + كومودينو'], ['弧形翼背软床 + 床头柜', 'Bed with curved wing headboard + nightstands', 'سرير بظهر منحنٍ مجنّح + كومودينو'], ['横纹靠背悬浮床 + 床头柜', 'Floating bed with horizontal-channel headboard + nightstands', 'سرير عائم بظهر مضلّع أفقياً + كومودينو'], ['方正布艺床 + 床头柜', 'Square fabric bed + nightstands', 'سرير قماش مربّع الخطوط + كومودينو'], ['圆角靠背圈绒床 + 床头柜', 'Bouclé bed with rounded headboard + nightstands', 'سرير بوكليه بظهر مستدير الزوايا + كومودينو'], ['蝶翼靠背床 + 床头柜', 'Butterfly-wing headboard bed + nightstands', 'سرير بظهر على شكل جناحي فراشة + كومودينو'], ['高低靠包软床 + 床头柜', 'Bed with high-low back cushions + nightstands', 'سرير بوسادتي ظهر متفاوتتي الارتفاع + كومودينو'], ['白石纹餐桌（黑漆板脚） + 4 椅', 'White stone dining table, black lacquer slab legs + 4 chairs', 'طاولة طعام حجر أبيض بأرجل لوحية سوداء + 4 كراسي'], ['黑白纹石餐桌（U 形脚） + 4 椅', 'Black-and-white veined stone table, U-shaped legs + 4 chairs', 'طاولة حجر معرّق أسود وأبيض بأرجل على شكل U + 4 كراسي'], ['黑石餐桌（弧形钢脚） + 4 椅', 'Black stone table, curved steel bases + 4 chairs', 'طاولة حجر أسود بقواعد فولاذية منحنية + 4 كراسي'], ['白晶石餐桌（镜面钢脚） + 4 椅', 'White crystal-stone table, mirror steel legs + 4 chairs', 'طاولة حجر أبيض بأرجل فولاذ مرآتي + 4 كراسي'], ['椭圆花纹石餐桌 + 4 椅', 'Oval patterned-stone table + 4 chairs', 'طاولة بيضاوية بحجر منقوش + 4 كراسي'], ['翼脚圆石几一组', 'Pair of round stone tables on fin bases', 'طاولتان حجريتان مستديرتان بقواعد زعنفية'], ['黑漆藤面几一组', 'Pair of black lacquer tables with rattan tops', 'طاولتان باللاكيه الأسود وسطح من الخيزران'], ['紫纹石圆几一组', 'Pair of round violet-veined marble tables', 'طاولتان مستديرتان من رخام معرّق بنفسجي'], ['异形岩板几', 'Free-form sintered stone table', 'طاولة بسطح حجري حرّ الشكل'], ['胡桃蘑菇几一组', 'Pair of walnut mushroom tables', 'طاولتان من الجوز على شكل فطر'], ['圆石几配皮凳边几', 'Round stone table with leather pouf and side table', 'طاولة حجرية مستديرة مع بوف جلد وطاولة جانبية'], ['椭圆岩板几（C 形脚）', 'Oval stone table on a C-shaped base', 'طاولة بيضاوية بسطح حجري وقاعدة على شكل C'], ['云朵形石几一组', 'Pair of cloud-shaped stone tables', 'طاولتان حجريتان على شكل سحابة'], ['方圆石几配红漆边几', 'Soft-square stone table with red lacquer side table', 'طاولة حجرية مربّعة مستديرة الزوايا مع طاولة جانبية باللاكيه الأحمر'], ['黑框长几配皮凳边几', 'Black-frame long table with leather poufs and side table', 'طاولة طويلة بإطار أسود مع بوفات جلد وطاولة جانبية'], ['原木铜挡板书桌 + 椅', 'Natural wood desk with copper gallery rail + chair', 'مكتب خشب طبيعي بحاجز نحاسي + كرسي'], ['原木椭圆书桌 + 椅', 'Natural wood oval desk + chair', 'مكتب بيضاوي من الخشب الطبيعي + كرسي'], ['胡桃椭圆书桌（细钢脚） + 椅', 'Walnut oval desk on slim steel legs + chair', 'مكتب جوز بيضاوي بأرجل فولاذية رفيعة + كرسي'], ['黑檀大班台 + 椅', 'Ebony executive desk + chair', 'مكتب تنفيذي من الأبنوس + كرسي'], ['可替换产品，按实物照片建模。', 'Swappable product, modelled from the product photo.', 'منتج قابل للاستبدال، مجسَّم عن صورة المنتج.'], ['可替换产品', 'Swappable product', 'منتج قابل للاستبدال'], ['换成别的款式，尺寸不变。带实物照片的是可替换产品。', 'Swap to another design; the footprint stays the same. Cards with a product photo are the swappable products.', 'بدّل إلى تصميم آخر مع بقاء المقاس كما هو. البطاقات التي تحمل صورة منتج هي المنتجات القابلة للاستبدال.'], ['混色雪尼尔', 'Mixed chenille', 'شنيل متعدد الألوان'], ['竹节麻', 'Slub linen', 'كتان بخيوط متفاوتة السماكة'], ['棉麻', 'Cotton-linen', 'قطن وكتان'], ['千鸟格雪尼尔', 'Houndstooth chenille', 'شنيل بنقشة هاوندستوث'], ['条纹圈纱', 'Striped bouclé', 'بوكليه مخطط'], ['绒布', 'Suede-touch velvet', 'مخمل بملمس الشامواه'], ['牛奶绒', 'Milk velvet', 'مخمل ناعم'], ['科技皮', 'Leather', 'جلد'], ['九类面料同价，每类有自己的一组颜色。', 'Nine fabric types at the same price; each has its own set of colours.', 'تسعة أنواع من الأقمشة بالسعر نفسه، ولكل نوع مجموعة ألوانه.'], ['象牙白', 'Ivory', 'عاجي'], ['米白', 'Off-white', 'أبيض مائل للبيج'], ['奶油黄', 'Cream yellow', 'أصفر كريمي'], ['卡其', 'Khaki', 'خاكي'], ['咖啡', 'Coffee', 'بنّي قهوة'], ['深咖', 'Dark brown', 'بنّي داكن'], ['中灰', 'Mid grey', 'رمادي متوسط'], ['灰褐', 'Taupe', 'رمادي بنّي'], ['黑色', 'Black', 'أسود'], ['蓝灰', 'Blue-grey', 'رمادي مزرق'], ['湖蓝', 'Lake blue', 'أزرق فيروزي'], ['青绿', 'Teal', 'أخضر مزرق'], ['孔雀蓝', 'Peacock blue', 'أزرق طاووسي'], ['草绿', 'Grass green', 'أخضر عشبي'], ['墨绿', 'Dark green', 'أخضر داكن'], ['芥末黄', 'Mustard', 'خردلي'], ['柠檬黄', 'Lemon yellow', 'أصفر ليموني'], ['橘色', 'Orange', 'برتقالي'], ['砖红', 'Brick red', 'أحمر قرميدي'], ['正红', 'Red', 'أحمر'], ['玫红', 'Rose red', 'أحمر وردي'], ['珊瑚粉', 'Coral pink', 'وردي مرجاني'], ['浅粉', 'Light pink', 'وردي فاتح'], ['藕粉', 'Dusty pink', 'وردي مغبر'], ['浅蓝灰', 'Pale blue-grey', 'رمادي مزرق فاتح'], ['更多', 'More', 'المزيد'], ['餐椅', 'Chairs', 'الكراسي'], ['圆枕靠背木椅', 'Wood chair with bolster back', 'كرسي خشبي بمسند أسطواني'], ['皮面实木椅', 'Solid wood chair with leather seat', 'كرسي خشب صلب بمقعد جلد'], ['圆环靠背木椅', 'Wood chair with ring-top back', 'كرسي خشبي بظهر تعلوه حلقة'], ['钢管圆座椅', 'Steel-tube chair with round seat', 'كرسي بأنابيب فولاذية ومقعد دائري'], ['全包皮椅', 'Fully leather-wrapped chair', 'كرسي مكسو بالجلد بالكامل'], ['九类面料价格相同。选好面料，再到“颜色”页选颜色。', 'All nine fabrics cost the same. Pick a fabric, then choose its colour on the Colour tab.', 'الأقمشة التسعة بالسعر نفسه. اختر القماش ثم اختر لونه من تبويب «اللون».'], ['屏幕上的颜色仅供参考，以现场实物样本为准。', 'Colours on screen are a guide only; the physical swatches on site are final.', 'الألوان على الشاشة للاستدلال فقط، والمرجع هو عينات الأقمشة الفعلية في الموقع.'], ['圆肩直排沙发', 'Straight sofa with rounded shoulders', 'أريكة مستقيمة بأكتاف مستديرة'], ['双瓣圆扶手沙发', 'Two-lobe sofa with rounded arms', 'أريكة بفصّين ومساند دائرية'],
    ['双瓣圈绒沙发', 'Two-lobe bouclé sofa', 'أريكة بوكليه بفصّين'], ['直排三人位沙发', 'Straight three-seat sofa', 'أريكة مستقيمة بثلاثة مقاعد'], ['拉扣模块沙发（带贵妃位）', 'Tufted modular sofa with chaise', 'أريكة معيارية منجّدة مع شيزلونج'],
    ['壁挂电视', 'Wall-mounted TV', 'تلفاز معلّق'], ['黑色长台电视柜', 'Black bench TV cabinet', 'خزانة تلفاز بقاعدة سوداء'], ['悬浮米色电视柜', 'Floating beige TV cabinet', 'خزانة تلفاز بيج معلّقة'], ['胡桃开放格电视柜', 'Walnut open-shelf TV cabinet', 'خزانة تلفاز من الجوز برفوف مفتوحة'],
    // ---- 家具说明（按句）
    ['23 户型电视墙旁的单椅', 'Accent chair beside the TV wall', 'كرسي مميّز بجانب جدار التلفاز'], ['胡桃实木框，锈红色横向绗缝垫', 'Solid walnut frame with a rust channel-quilted cushion', 'هيكل من خشب الجوز مع وسادة مبطّنة بلون صدئي'],
    ['主卧床头挂画（示意）', 'Bedroom artwork (indicative)', 'لوحة غرفة النوم (للتوضيح)'], ['床头挂画（示意）', 'Bedroom artwork (indicative)', 'لوحة غرفة النوم (للتوضيح)'],
    ['方案三沙发背景墙挂画（示意）', 'Living room artwork (indicative)', 'لوحة غرفة المعيشة (للتوضيح)'], ['方案二沙发背景墙挂画（示意）', 'Living room artwork (indicative)', 'لوحة غرفة المعيشة (للتوضيح)'],
    ['沙发背景墙挂画（示意色块，不是原画）', 'Living room artwork (indicative)', 'لوحة غرفة المعيشة (للتوضيح)'], ['玄关肌理画（示意）', 'Foyer artwork (indicative)', 'لوحة الردهة (للتوضيح)'],
    ['深灰褐低台床，双片靠包床头，竖纹圆柱床头柜', 'Low platform bed in dark taupe, cushioned headboard, fluted round bedside tables', 'سرير منخفض بلون رمادي داكن، لوح رأس بوسائد، كومودينو أسطواني مضلّع'],
    ['弧形环抱床头，奶白圈绒，圆形三抽床头柜', 'Curved wraparound headboard in cream bouclé, round three-drawer bedside tables', 'لوح رأس منحنٍ من قماش البوكليه الكريمي، كومودينو دائري بثلاثة أدراج'],
    ['奶白双靠包床头，竖纹圆柱床头柜配金色底座台灯', 'Cream double-cushion headboard, fluted round bedside tables with brass-base lamps', 'لوح رأس كريمي بوسادتين، كومودينو أسطواني مضلّع مع مصباح بقاعدة ذهبية'],
    ['灰褐方格拉扣床头，圆形三抽床头柜和蘑菇灯', 'Taupe grid-tufted headboard, round three-drawer bedside tables and mushroom lamps', 'لوح رأس رمادي بني بتنجيد مربعات، كومودينو دائري بثلاثة أدراج ومصباح فطر'],
    ['白金石纹台面，香槟金弧形金属脚', 'White-gold marble top on curved champagne metal legs', 'سطح رخامي أبيض ذهبي على أرجل معدنية منحنية بلون الشمبانيا'],
    ['胡桃原木边台面，白色雕塑感石脚', 'Live-edge walnut top on sculptural white stone legs', 'سطح من خشب الجوز بحافة طبيعية على أرجل حجرية بيضاء نحتية'],
    ['深色石纹跑道形台面，古铜椭圆墩脚', 'Dark marble racetrack top on bronze oval pedestals', 'سطح رخامي داكن بيضاوي على قاعدتين برونزيتين'], ['整块白色石纹低几', 'Low monolithic white marble table', 'طاولة منخفضة من الرخام الأبيض بكتلة واحدة'],
    ['米白石纹矮几，配一只高一截的黑色石纹小几', 'Low ivory marble table paired with a taller black marble side table', 'طاولة منخفضة من الرخام العاجي مع طاولة جانبية أعلى من الرخام الأسود'],
    ['洞石圆台面，双圆柱木脚', 'Round travertine top on two fluted wood columns', 'سطح دائري من الترافرتين على عمودين خشبيين'], ['落地陶瓶里插一把蒲苇', 'Pampas grass in a ceramic floor vase', 'عشب البامباس في مزهرية أرضية خزفية'],
    ['马鞍棕皮面，黑色钢架，棕色壳形椅', 'Leather top on a black steel frame, with a tan shell chair', 'سطح من جلد السرج على هيكل فولاذي أسود مع كرسي بني'],
    ['圆角实木台面，圆柱脚，米白餐椅式书椅', 'Rounded solid-wood top on a column leg, with an ivory chair', 'سطح خشبي بزوايا دائرية على قاعدة أسطوانية مع كرسي عاجي'],
    ['椭圆岩板台面，镜面锥形脚，棕色马鞍皮餐椅', 'Oval sintered-stone top on a mirror-polished cone base, tan leather chairs', 'سطح بيضاوي من الحجر الملبّد على قاعدة مخروطية لامعة، كراسي من الجلد البني'],
    ['白色石纹椭圆台面，香槟色双圆柱脚，胡桃弧背椅', 'White marble oval top on two champagne columns, walnut curved-back chairs', 'سطح بيضاوي من الرخام الأبيض على عمودين بلون الشمبانيا، كراسي جوز بظهر منحنٍ'],
    ['木色椭圆台面，镜面锥形金属脚，胡桃弧背椅', 'Oval wood-tone top on a mirror-polished cone base, walnut curved-back chairs', 'سطح بيضاوي بلون الخشب على قاعدة مخروطية لامعة، كراسي جوز بظهر منحنٍ'],
    ['洞石台面，胡桃镂空板脚，胡桃弧背餐椅', 'Travertine top on open walnut panel legs, walnut curved-back chairs', 'سطح من الترافرتين على أرجل لوحية من الجوز، كراسي جوز بظهر منحنٍ'],
    ['椭圆台面，镜面锥形脚，黑框布艺餐椅', 'Oval top on a mirror-polished cone base, black-frame upholstered chairs', 'سطح بيضاوي على قاعدة مخروطية لامعة، كراسي منجّدة بهيكل أسود'],
    ['半球灯罩落地灯，可以开关', 'Floor lamp with a dome shade; can be switched on and off', 'مصباح أرضي بغطاء نصف كروي يمكن تشغيله وإطفاؤه'], ['洞石盆橄榄树', 'Olive tree in a travertine planter', 'شجرة زيتون في حوض من الترافرتين'],
    ['藤编贝壳椅身，深色金属脚，深蓝坐垫', 'Woven rattan shell on dark metal legs, navy seat cushion', 'مقعد من الروطان المنسوج على أرجل معدنية داكنة مع وسادة كحلية'],
    ['藤编椅身，白色金属框，灰蓝坐垫', 'Woven rattan body on a white metal frame, grey-blue cushion', 'مقعد من الروطان على هيكل معدني أبيض مع وسادة رمادية زرقاء'],
    ['深色金属圆几', 'Dark metal round table', 'طاولة دائرية معدنية داكنة'], ['木色椭圆台面，白色金属框', 'Oval wood-tone top on a white metal frame', 'سطح بيضاوي بلون الخشب على هيكل معدني أبيض'],
    ['沙发端头的洞石方台和摆件', 'Travertine plinth with a sculpture at the sofa end', 'قاعدة من الترافرتين مع منحوتة بجانب الأريكة'],
    ['大户型客厅、卧室地毯，横向起伏的高低绒条带', 'Living and bedroom rug with banded high-low pile', 'سجادة للمعيشة وغرفة النوم بخطوط بارزة ومنخفضة'],
    ['客厅手工簇绒地毯，交叠弧形图案，高低绒', 'Hand-tufted living room rug with overlapping arcs in high-low pile', 'سجادة معيشة يدوية بأقواس متداخلة ووبر متفاوت'],
    ['书房圆毯，偏心同心环图案', 'Round study rug with off-centre rings', 'سجادة دائرية للمكتب بحلقات غير متمركزة'],
    ['客厅手工簇绒地毯，素色细织纹', 'Hand-tufted living room rug in a plain fine weave', 'سجادة معيشة يدوية سادة بنسيج ناعم'], ['大户型客厅、卧室地毯，素色细织纹', 'Living and bedroom rug in a plain fine weave', 'سجادة سادة بنسيج ناعم للمعيشة وغرفة النوم'], ['书房圆毯，素色细织纹', 'Round study rug in a plain fine weave', 'سجادة دائرية سادة بنسيج ناعم للمكتب'],
    ['胡桃实木框，灰褐色拉扣皮座垫，酒红色编织靠背', 'Solid walnut frame, tufted taupe leather seat, burgundy woven back', 'إطار من خشب الجوز المصمت، مقعد من الجلد الرمادي البني بأزرار، وظهر مجدول بلون عنّابي'],
    ['洞石圆台面，三只竖纹圆柱木脚', 'Round travertine top on three fluted wood columns', 'سطح دائري من الترافرتين على ثلاثة أعمدة خشبية مضلّعة'], ['胡桃实木框，灰米色皮座垫，锈红色绗缝靠垫', 'Solid walnut frame, greige leather seat cushion, rust quilted back cushion', 'هيكل من خشب الجوز، وسادة مقعد جلدية بلون رمادي بيج، ووسادة ظهر مبطّنة بلون صدئي'],
    ['蝴蝶弧形软床 + 圆床头柜', 'Butterfly curved bed + round bedside tables', 'سرير منحنٍ بطراز الفراشة + كومودينو دائري'], ['床头向两侧弧形环抱，奶白圈绒，圆形三抽床头柜', 'Headboard curving round both sides, cream bouclé, round three-drawer bedside tables', 'لوح رأس ينحني حول الجانبين، بوكليه كريمي، كومودينو دائري بثلاثة أدراج'],
    ['书房窗边的胡桃旋转书架，立柱从地面顶到天花', 'Walnut rotating bookshelf by the study window, floor to ceiling', 'رف كتب دوّار من الجوز بجانب نافذة المكتب من الأرض إلى السقف'],
    ['直排，圆肩扶手和靠背连成一圈，通长圆胖坐垫，米灰粗纺面料', 'Straight sofa; rounded arms and back wrap around as one shell, one long plump seat cushion, grey-beige textured weave', 'أريكة مستقيمة؛ المساند المستديرة والظهر يلتفّان كهيكل واحد، مع وسادة جلوس واحدة ممتلئة بطول الأريكة، بقماش منسوج رمادي مائل للبيج'],
    ['双瓣座面，两端大圆扶手，奶白圈绒，配灰绿靠包', 'Two-lobe seat with large rounded arms in cream bouclé, sage cushions', 'مقعد بفصّين ومساند دائرية كبيرة من البوكليه الكريمي مع وسائد خضراء رمادية'],
    ['双瓣圆弧，奶白圈绒', 'Two-lobe curved sofa in cream bouclé', 'أريكة منحنية بفصّين من البوكليه الكريمي'],
    ['方扶手直排，米灰肌理面料，四只松软靠包', 'Straight sofa with square arms in greige textured fabric, four loose cushions', 'أريكة مستقيمة بمساند مربعة وقماش رمادي بيج مع أربع وسائد'],
    ['方块拉扣软包，一端带贵妃位，燕麦色', 'Grid-tufted modular sofa with a chaise at one end, in oatmeal', 'أريكة معيارية بتنجيد مربعات مع شيزلونج في أحد الطرفين بلون الشوفان'],
    ['壁挂电视，可以开关', 'Wall-mounted TV; can be switched on and off', 'تلفاز معلّق يمكن تشغيله وإطفاؤه'],
    ['黑色金属矮台，上置灰皮面两抽柜体，长 2.2 米', 'Black metal bench carrying a grey leather two-drawer unit, 2.2 m long', 'قاعدة معدنية سوداء تحمل وحدة بدرجين من الجلد الرمادي بطول 2.2 م'],
    ['米色柜身，白色锥脚，胡桃圆端，长 2.2 米', 'Beige body on white tapered feet with a rounded walnut end, 2.2 m long', 'جسم بيج على أرجل بيضاء مخروطية مع طرف دائري من الجوز بطول 2.2 م'],
    ['左侧胡桃开放格，右侧米色柜门', 'Open walnut shelves on the left, beige doors on the right', 'رفوف مفتوحة من الجوز يسارًا وأبواب بيج يمينًا'], ['胡桃开放格配米色柜门', 'Open walnut shelves with beige doors', 'رفوف مفتوحة من الجوز مع أبواب بيج']
  ];
  var HINT = {
    zh: '<b>点家具</b>换款式、面料、颜色　<b>点地面</b>走过去　<b>拖动</b>转视角',
    en: '<b>Tap any piece of furniture</b> to change its style, fabric and colour · <b>Tap the floor</b> to walk there · <b>Drag</b> to look around',
    ar: '<b>اضغط على أي قطعة أثاث</b> لتغيير التصميم والقماش واللون · <b>اضغط على الأرض</b> للمشي إليها · <b>اسحب</b> لتدوير المنظر'
  };
  var MAP = { en: {}, ar: {} }; D.forEach(function (r) { MAP.en[r[0]] = r[1]; MAP.ar[r[0]] = r[2]; });
  var lang = 'en'; try { var sv = localStorage.getItem('hbt-lang'); if (sv === 'ar' || sv === 'en' || sv === 'zh') lang = sv; } catch (e) { } { var ql = (location.search.match(/[?&]lang=(en|ar|zh)/) || [])[1]; if (ql) lang = ql; }
  var HAN = /[一-鿿]/, N = { '一': 1, '二': 2, '三': 3 }, ar = function () { return lang === 'ar'; };
  var U = function (n) { return ar() ? 'الوحدة ' + n : 'Unit ' + n; }, SC = function (c) { return (ar() ? 'التصميم ' : 'Scheme ') + N[c]; };
  var RULES = [
    [/^(\d+) 户型$/, function (m) { return U(m[1]); }],
    [/^方案([一二三])$/, function (m) { return SC(m[1]); }],
    [/^(\d+) 户型 选配清单$/, function (m) { return U(m[1]) + ' · ' + t('选配清单'); }],
    [/^哈布图尔塔 (\d+) 户型 软装选配清单$/, function (m) { return (ar() ? 'برج الحبتور · ' : 'Al Habtoor Tower · ') + U(m[1]) + ' · ' + (ar() ? 'قائمة باقة الأثاث' : 'Furniture package list'); }],
    [/^(\d+) 户型 · (.+)$/, function (m) { return U(m[1]) + ' · ' + t(m[2]); }],
    [/^(.*)。下面是现在摆在房间里的全部家具，共 (\d+) 件（套）。$/, function (m) { return t(m[1]) + (ar() ? '. جميع قطع هذا التصميم: ' + m[2] + ' قطعة.' : '. Everything in this scheme: ' + m[2] + ' pieces.'); }],
    [/^已换成方案([一二三])/, function (m) { return (ar() ? 'تم التبديل إلى ' : 'Switched to ') + SC(m[1]); }],
    [/^(\d+) 户型方案([一二三])$/, function (m) { return U(m[1]) + (ar() ? '، ' : ', ') + SC(m[2]); }],
    [/^(\d+) 方案([一二三]) \/ (\d+) 方案([一二三])$/, function (m) { return U(m[1]) + ' ' + SC(m[2]) + ' / ' + U(m[3]) + ' ' + SC(m[4]); }],
    [/^(\d+) 户型阳台$/, function (m) { return ar() ? 'شرفة ' + U(m[1]) : U(m[1]) + ' balcony'; }],
    [/^(\d+) 户型卧室 \d$/, function (m) { return ar() ? 'غرفة نوم ' + U(m[1]) : U(m[1]) + ' bedroom'; }],
    [/^(.+)效果图$/, function (m) { return t(m[1]); }],
    [/^(.+?)　(.+)$/, function (m) { return t(m[1]) + ' · ' + t(m[2]); }],
    [/^(.+?) \+ 4 把(.+)$/, function (m) { var ch = MAP[lang][m[2]], k, t; if (ch === undefined) return m[0]; for (k in MAP[lang]) if (k.indexOf(m[1] + ' + 4') === 0) { t = MAP[lang][k]; break; } if (!t) return m[0]; return t.split(' + 4')[0] + ' + 4 × ' + ch; }],
    [/^([A-Z][\x20-\x7e]*?) ([\u4e00-\u9fff][^。]*)$/, function (m) { return MAP[lang][m[2]] !== undefined ? m[1] + ' ' + MAP[lang][m[2]] : m[0]; }]
  ];
  var SIZE = {
    en: [['尺寸待确认', 'Size to be confirmed'], ['主几 ', 'Main table '], ['效果图标注 ', ''], [' 英寸', '″'], ['（顶到天花）', ' (floor to ceiling)'], ['1.8 米床，', '1.8 m bed, '], ['桌约 ', 'Table '], ['床约 ', 'Bed '], ['约 高 ', 'H '], ['约 ', ''], ['大 ', 'Large '], ['，小 ', ', small ']],
    ar: [['尺寸待确认', 'المقاس قيد التأكيد'], ['主几 ', 'الطاولة الرئيسية '], ['效果图标注 ', ''], [' 英寸', ' بوصة'], ['（顶到天花）', ' (من الأرض إلى السقف)'], ['1.8 米床，', 'سرير 1.8 م، '], ['桌约 ', 'الطاولة '], ['床约 ', 'السرير '], ['约 高 ', 'الارتفاع '], ['约 ', ''], ['大 ', 'الكبيرة '], ['，小 ', '، الصغيرة ']]
  };
  function core(s) {
    var hit = MAP[lang][s]; if (hit !== undefined) return hit;
    for (var i = 0; i < RULES.length; i++) { var m = s.match(RULES[i][0]); if (m) return RULES[i][1](m); }
    if (s.indexOf('。') >= 0) return s.split('。').filter(function (x) { return x; }).map(core).join('. ') + (/。$/.test(s) ? '.' : '');
    if (/尺寸待确认|英寸|mm/.test(s)) { SIZE[lang].forEach(function (p) { s = s.split(p[0]).join(p[1]); }); return s; }
    return s;
  }
  // 阿拉伯文是从右往左排的，尺寸这类“数字 × 数字”要单独按从左往右隔离，否则顺序会被倒过来
  function iso(s) { return ar() ? s.replace(/Ø?\d[\d.]*(?: × Ø?\d[\d.]*)+(?: mm)?|Ø?\d[\d.]* mm/g, function (x) { return '\u2066' + x + '\u2069'; }) : s; }
  function t(s) { if (typeof s !== 'string' || lang === 'zh' || !HAN.test(s)) return s; var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); return m[1].replace(/　/g, ' ') + iso(core(m[2])) + m[3].replace(/　/g, ' '); }

  // ---- 页面上的文字：记住中文原文，按当前语言写回
  var ATTR = ['title', 'aria-label', 'alt', 'placeholder'];
  function skip(n) { for (var p = n.nodeType === 1 ? n : n.parentNode; p && p.nodeType === 1; p = p.parentNode) { if (p.hasAttribute('data-noi18n') || p.tagName === 'SCRIPT' || p.tagName === 'STYLE') return true; } return false; }
  function doText(n) {
    var v = n.nodeValue; if (n.__out === undefined || v !== n.__out) { if (!HAN.test(v)) { n.__zh = undefined; n.__out = undefined; return; } n.__zh = v; }
    if (n.__zh === undefined || skip(n)) return; var out = t(n.__zh); n.__out = out; if (out !== v) n.nodeValue = out;
  }
  function doAttr(el, a) {
    var v = el.getAttribute(a); if (v === null) return; var st = el.__zhA || (el.__zhA = {}), o = st[a];
    if (!o || v !== o.out) { if (!HAN.test(v)) { delete st[a]; return; } o = st[a] = { zh: v }; }
    if (skip(el)) return; o.out = t(o.zh); if (o.out !== v) el.setAttribute(a, o.out);
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root); if (root.nodeType !== 1) return;
    ATTR.forEach(function (a) { doAttr(root, a); });
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else ATTR.forEach(function (a) { doAttr(n, a); }); }
  }
  function setLang(l) {
    lang = l === 'ar' || l === 'zh' ? l : 'en'; try { localStorage.setItem('hbt-lang', lang); } catch (e) { }
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang; if (document.body) document.body.dir = ar() ? 'rtl' : 'ltr';
    var h = document.getElementById('hint'); if (h) h.innerHTML = HINT[lang];
    [].forEach.call(document.querySelectorAll('#langBtns button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
    walk(document.documentElement); try { window.dispatchEvent(new Event('hbt-lang')); } catch (e) { }
  }
  window.HBT_T = t; window.HBT_I18N = { t: t, set: setLang, get lang() { return lang; } };
  new MutationObserver(function (list) {
    list.forEach(function (mu) {
      if (mu.type === 'characterData') doText(mu.target); else if (mu.type === 'attributes') doAttr(mu.target, mu.attributeName);
      else [].forEach.call(mu.addedNodes, walk);
    });
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  var lb = document.getElementById('langBtns'); if (lb) lb.addEventListener('click', function (e) { var l = e.target && e.target.getAttribute && e.target.getAttribute('data-lang'); if (l) setLang(l); });
  setLang(lang);
})();
