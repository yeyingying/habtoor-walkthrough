// ===== 上线前只需要改这个文件 =====
window.CFG = {
  api: '',                       // 收款接口地址（见 api/README）。留空 = 不收款，订单以邮件形式发给工作室
  site: 'https://yeyingying.github.io/habtoor-walkthrough/shop/',                      // 正式网址，例如 'https://set.atelierselect.studio/'；留空则用当前网址生成分享链接
  email: 'kathy@atelierselect.studio',
  whatsapp: '',                  // 例如 '9715xxxxxxxx'；留空则不显示 WhatsApp 按钮
  depositPct: 30,                // 定金比例（待业主确认）
  methods: ['card', 'apple', 'bank'], // 正式发布前，只留已经开通的
  bnplMax: 20000,                // Tabby / Tamara 单笔上限（AED），超过就只对定金开放
  walk: { G: '../#unit-18', D: '../#unit-23' },
  tv: {},                        // 默认套装里电视的英寸数，例如 { all: 55, D: 65 }（D = 23 户型）。留空 = 页面写“按您的电视墙定尺寸”
  deco: 0,                       // 装饰套装的价格（AED）。0 = 页面写“单独报价”
  // 整套价（AED，含运费）。base = 业主已定；add = 按业主公式推算的加价，网页上标“估价”
  price: { G: 44500, D: 49998, base: 44500, bedroom: 9300, den: 6800, noDining: -6600 },
  firm: ['G', 'D']               // 已定价的户型，其余显示为估价
};
