/* ==========================================================================
   data.js — 行业数据集 / 文案语料 / 供应链 / 战略模板
   所有数字为可编辑的推演基准值（演示口径），用于方案讨论。
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------- 行业 ---------- */
  const INDUSTRIES = {
    newtea: {
      key: 'newtea',
      name: '新式茶饮',
      short: '即饮茶',
      size: 1240,
      cagr: 9.8,
      margin: 46,
      priceBand: [5, 18],
      aovMult: 2,
      supplyRatios: [.15, .10, .075, .033, .042, .167],
      funnel: { imp: 8000000, ctr: 2.6, addCart: 26, pay: 55, rep: 30 },
      demo: {
        name: '山茶野', latin: 'CHAYE',
        product: '原叶冷萃茶',
        price: 12,
        promise: '把一整片茶山，冷萃进这瓶里',
        audience: '25–35 岁一线城市通勤白领',
        pains: ['下午三点犯困', '想喝甜的又怕糖', '便利店只有那几瓶'],
        points: ['0 糖 0 脂', '原叶 12 小时冷萃', '可回收铝瓶'],
        competitors: ['东方树叶', '三得利乌龙茶', '元气森林燃茶']
      },
      search: [42, 45, 51, 58, 74, 88, 96, 91, 78, 66, 58, 63],
      channels: [
        { name: '内容种草', v: 34, roas: 2.4 },
        { name: '即时零售', v: 27, roas: 3.1 },
        { name: '便利店货架', v: 21, roas: 2.8 },
        { name: '电商旗舰', v: 12, roas: 3.6 },
        { name: '私域复购', v: 6, roas: 5.2 }
      ],
      sentiment: { pos: 54, neu: 33, neg: 13 },
      competitorsShare: [
        { name: '东方树叶', share: 27, color: '#E97845' },
        { name: '三得利', share: 21, color: '#D9B76A' },
        { name: '元气森林', share: 14, color: '#9AA8B7' },
        { name: '茶 π', share: 9, color: '#8FCB9A' },
        { name: '区域品牌', share: 29, color: '#4A4238' }
      ],
      keywords: [
        { name: '0 糖茶饮', v: 96 }, { name: '冷萃', v: 78 }, { name: '无糖', v: 74 },
        { name: '茶多酚', v: 51 }, { name: '办公室饮品', v: 46 }, { name: '铝瓶', v: 22 }
      ],
      signals: [
        { type: 'o', title: '无糖茶连续 7 个季度双位数增长', desc: '便利店冷柜 SKU 占比从 18% 升至 31%，货架正在向无糖迁移。', conf: 86, act: '优先拿下 300–800 家核心便利店铺货' },
        { type: 'o', title: '「下午三点」成为茶饮搜索高峰词', desc: '14:00–16:00 时段相关内容互动率高出大盘 41%。', conf: 74, act: '内容投放时段锁定 13:30–16:30' },
        { type: 'w', title: '铝瓶成本同比上涨 12%', desc: '包装成本占比抬升，单瓶毛利承压约 1.4 元。', conf: 68, act: '锁定半年期铝材价格或切换部分 PET 产线' },
        { type: 'r', title: '头部品牌发起 9.9 元价格战', desc: '华东区域终端价下探，新品牌跟随将失去毛利空间。', conf: 81, act: '不跟价，改打「单瓶茶多酚含量」价值锚' },
        { type: 'w', title: '「配料表干净」成为新的决策入口', desc: '相关内容中「配料表」提及量同比增长 2.3 倍。', conf: 79, act: '把配料表做成正面包装视觉资产' }
      ],
      segments: [
        {
          id: 's1', name: '控糖通勤族', code: 'SEG-01', size: 186, growth: 18.4, margin: 48, comp: 4, fit: 92,
          desc: '每天通勤 1 小时以上的写字楼人群，已被无糖概念教育完成，复购靠「顺手买到」。',
          age: '25–34 岁', city: '一线 / 新一线', job: '互联网、金融、咨询',
          scene: '上午到工位、下午犯困', motive: '控糖但不牺牲口感',
          tags: ['高复购', '便利店依赖', '价格敏感度低']
        },
        {
          id: 's2', name: '午后提神打工人', code: 'SEG-02', size: 142, growth: 12.1, margin: 44, comp: 5, fit: 78,
          desc: '用咖啡因续命的加班人群，把茶当咖啡的温和替代，对「提神效率」有明确诉求。',
          age: '22–30 岁', city: '一线 / 二线', job: '广告、设计、程序员',
          scene: '午后会议前、加班到 21 点', motive: '温和提神不心悸',
          tags: ['高频', '场景明确', '易被内容打动']
        },
        {
          id: 's3', name: '国风尝鲜党', code: 'SEG-03', size: 88, growth: 26.7, margin: 52, comp: 2, fit: 84,
          desc: '为设计和故事买单的年轻人，愿意为「原叶」「山场」「节气」这些词多付 3–5 元。',
          age: '18–27 岁', city: '新一线 / 二线', job: '学生、内容从业者',
          scene: '周末逛街、拍照分享', motive: '审美认同与社交货币',
          tags: ['高毛利', '低竞争', '强传播']
        },
        {
          id: 's4', name: '轻断食健身人群', code: 'SEG-04', size: 64, growth: 31.2, margin: 41, comp: 3, fit: 69,
          desc: '把饮料当补剂看的人，会逐条读营养成分表，对「0 卡」「茶多酚」有硬指标要求。',
          age: '24–38 岁', city: '一线', job: '健身教练、外企白领',
          scene: '训练后、代餐搭配', motive: '零负担补水',
          tags: ['高增速', '专业背书需求', '小众']
        },
        {
          id: 's5', name: '家庭囤货决策者', code: 'SEG-05', size: 210, growth: 6.3, margin: 33, comp: 5, fit: 41,
          desc: '为全家采购的 35–45 岁人群，看重箱装性价比与保质期，对品牌故事不敏感。',
          age: '35–45 岁', city: '二线 / 三线', job: '家庭主购',
          scene: '电商大促、周末囤货', motive: '划算、孩子能喝',
          tags: ['规模大', '毛利薄', '价格战']
        }
      ]
    },

    device: {
      key: 'device',
      name: '智能硬件',
      short: '护眼照明',
      size: 486,
      cagr: 15.6,
      margin: 38,
      priceBand: [299, 1299],
      aovMult: 1,
      supplyRatios: [.34, .11, .06, .03, .045, .15],
      funnel: { imp: 1200000, ctr: 1.8, addCart: 18, pay: 32, rep: 12 },
      demo: {
        name: '流明', latin: 'LUMEN',
        product: '全光谱护眼台灯',
        price: 699,
        promise: '把正午的光，搬进你的书桌',
        audience: '居家办公与备考人群',
        pains: ['晚上看屏幕眼睛干', '桌面光线有阴影', '台灯占地方'],
        points: ['全光谱 Ra98', '自动调光无频闪', '一体折叠仅 1.8cm'],
        competitors: ['明基 BenQ', '小米米家', '松下']
      },
      search: [58, 62, 55, 61, 70, 76, 82, 88, 95, 102, 118, 126],
      channels: [
        { name: '内容测评', v: 31, roas: 2.9 },
        { name: '电商搜索', v: 29, roas: 4.2 },
        { name: '直播带货', v: 18, roas: 2.2 },
        { name: '家装渠道', v: 14, roas: 3.4 },
        { name: '企业采购', v: 8, roas: 6.1 }
      ],
      sentiment: { pos: 47, neu: 38, neg: 15 },
      competitorsShare: [
        { name: '明基 BenQ', share: 24, color: '#E97845' },
        { name: '小米米家', share: 22, color: '#D9B76A' },
        { name: '松下', share: 15, color: '#9AA8B7' },
        { name: '网易严选', share: 8, color: '#8FCB9A' },
        { name: '白牌', share: 31, color: '#4A4238' }
      ],
      keywords: [
        { name: '护眼台灯', v: 98 }, { name: '全光谱', v: 71 }, { name: '无频闪', v: 66 },
        { name: 'Ra98', v: 44 }, { name: '书桌改造', v: 58 }, { name: '考研', v: 63 }
      ],
      signals: [
        { type: 'o', title: '「全光谱」搜索量一年翻倍', desc: '从参数词变成购买理由，内容侧解释成本正在下降。', conf: 84, act: '把 Ra98 做成可对比的视觉实验' },
        { type: 'o', title: '开学季 + 考研季形成双峰', desc: '8–9 月与 11–12 月两个销售峰值，间隔恰好一次复购周期。', conf: 77, act: '两波大促各备 45 天库存' },
        { type: 'w', title: '白牌以 1/3 价格抢占搜索位', desc: '低价链接占据「护眼台灯」前 20 名中的 11 席。', conf: 72, act: '主图前置「频闪实测」建立信任门槛' },
        { type: 'r', title: '3C 认证抽检趋严', desc: '护眼灯频闪与照度均匀度成为重点抽检项。', conf: 65, act: '提前完成新版检测并公示报告' },
        { type: 'w', title: '「书桌改造」内容外溢到家居', desc: '台灯作为桌面场景的一部分被连带种草。', conf: 69, act: '与桌面收纳、显示器支架做组合投放' }
      ],
      segments: [
        {
          id: 's1', name: '考研备考党', code: 'SEG-01', size: 92, growth: 22.8, margin: 41, comp: 3, fit: 88,
          desc: '每天在书桌前 10 小时以上，对「眼睛不酸」有强感知，预算 300–600 元，决策快。',
          age: '21–26 岁', city: '全国高校城市', job: '在校生 / 二战考生',
          scene: '晚自习、宿舍书桌', motive: '长时间用眼不疲劳',
          tags: ['季节性', '口碑传播', '内容敏感']
        },
        {
          id: 's2', name: '居家办公族', code: 'SEG-02', size: 138, growth: 16.2, margin: 46, comp: 4, fit: 82,
          desc: '把工位搬回家的人，愿意为「桌面体面」付费，同时在意占空间与走线。',
          age: '26–40 岁', city: '一线 / 新一线', job: '互联网、设计、外贸',
          scene: '家庭办公桌、视频会议', motive: '专业感与舒适度',
          tags: ['客单价高', '套装销售', '重设计']
        },
        {
          id: 's3', name: '儿童护眼家长', code: 'SEG-03', size: 164, growth: 11.4, margin: 38, comp: 5, fit: 64,
          desc: '为孩子写作业买灯，决策链长、比价充分，最看重认证与「医生推荐」。',
          age: '32–45 岁', city: '二线以上', job: '有学龄子女家庭',
          scene: '作业桌、钢琴谱架', motive: '不让孩子近视加深',
          tags: ['规模大', '高信任门槛', '决策慢']
        },
        {
          id: 's4', name: '设计从业者', code: 'SEG-04', size: 46, growth: 19.5, margin: 52, comp: 2, fit: 79,
          desc: '对显色指数与色温有专业判断，是天然的意见领袖，愿意为参数付溢价。',
          age: '24–38 岁', city: '一线', job: '设计师、摄影师、插画师',
          scene: '修图、手绘、打样', motive: '色彩准确',
          tags: ['高毛利', 'KOL 池', '低竞争']
        },
        {
          id: 's5', name: '智能家居玩家', code: 'SEG-05', size: 58, growth: 27.3, margin: 35, comp: 3, fit: 57,
          desc: '追求全屋联动与自动化场景，会因为「接入生态」而买，也会因为不兼容而退货。',
          age: '25–40 岁', city: '一线 / 新一线', job: '科技从业者',
          scene: '全屋智能、场景联动', motive: '自动化与可玩性',
          tags: ['高增速', '生态依赖', '售后成本高']
        }
      ]
    },

    beauty: {
      key: 'beauty',
      name: '功效护肤',
      short: '屏障修护',
      size: 782,
      cagr: 18.9,
      margin: 62,
      priceBand: [89, 399],
      aovMult: 1.5,
      supplyRatios: [.10, .07, .045, .02, .035, .18],
      funnel: { imp: 1100000, ctr: 2.2, addCart: 24, pay: 48, rep: 38 },
      demo: {
        name: 'DERMA 14', latin: 'DERMA14',
        product: '神经酰胺屏障修护霜',
        price: 199,
        promise: '14 天，把皮肤的墙重新砌起来',
        audience: '反复烂脸的敏感肌人群',
        pains: ['换季就泛红刺痛', '护肤品越用越薄', '医美后不知道涂什么'],
        points: ['5 重神经酰胺', '无香精无酒精', '14 天临床修护数据'],
        competitors: ['薇诺娜', '理肤泉 B5', '玉泽']
      },
      search: [66, 71, 84, 92, 88, 79, 83, 90, 96, 105, 132, 148],
      channels: [
        { name: '内容种草', v: 36, roas: 2.6 },
        { name: '直播', v: 24, roas: 2.1 },
        { name: '电商搜索', v: 22, roas: 4.8 },
        { name: '私域复购', v: 12, roas: 6.4 },
        { name: '医美机构', v: 6, roas: 7.2 }
      ],
      sentiment: { pos: 51, neu: 31, neg: 18 },
      competitorsShare: [
        { name: '薇诺娜', share: 26, color: '#E97845' },
        { name: '理肤泉', share: 19, color: '#D9B76A' },
        { name: '玉泽', share: 13, color: '#9AA8B7' },
        { name: '珂润', share: 10, color: '#8FCB9A' },
        { name: '新锐白牌', share: 32, color: '#4A4238' }
      ],
      keywords: [
        { name: '屏障修护', v: 94 }, { name: '敏感肌', v: 99 }, { name: '神经酰胺', v: 81 },
        { name: '医美后修复', v: 63 }, { name: '烂脸', v: 72 }, { name: '成分表', v: 57 }
      ],
      signals: [
        { type: 'o', title: '「医美后修复」需求外溢到日常护肤', desc: '相关笔记半年增长 168%，用户把术后护理方案日常化。', conf: 83, act: '开发医美机构联名小样装' },
        { type: 'o', title: '成分党从「看浓度」转向「看配比」', desc: '单一高浓度叙事失效，协同配方成为新信任点。', conf: 76, act: '公开 5 重神经酰胺配比逻辑' },
        { type: 'r', title: '功效宣称监管收紧', desc: '「修复」类宣称需提供人体功效报告，违规成本上升。', conf: 88, act: '14 天临床数据完成备案并可视化' },
        { type: 'w', title: '大牌平替内容挤压新品牌流量', desc: '「平替」关键词下国际大牌占据 60% 曝光。', conf: 70, act: '避开平替叙事，做「术后专供」差异位' },
        { type: 'w', title: '敏感肌人群规模仍在扩大', desc: '自报敏感肌比例三年从 34% 升至 46%。', conf: 80, act: '把「敏感肌」细分为泛红/刺痛/脱屑三型' }
      ],
      segments: [
        {
          id: 's1', name: '反复烂脸敏感肌', code: 'SEG-01', size: 124, growth: 24.6, margin: 66, comp: 4, fit: 94,
          desc: '试过太多产品、对成分表有基本认知，只要「不再烂脸」就愿意复购，是口碑起点。',
          age: '22–35 岁', city: '一线 / 新一线', job: '白领、教师、医护',
          scene: '换季、熬夜后、换新产品', motive: '稳定不反复',
          tags: ['高复购', '高信任门槛', '口碑强']
        },
        {
          id: 's2', name: '医美术后人群', code: 'SEG-02', size: 58, growth: 41.2, margin: 72, comp: 2, fit: 87,
          desc: '做完光电项目后有明确修护窗口期，客单价高、决策依赖医生与机构推荐。',
          age: '25–42 岁', city: '一线 / 新一线', job: '中高收入女性',
          scene: '术后 0–14 天', motive: '快速褪红、不反黑',
          tags: ['高增速', '高客单', '渠道壁垒']
        },
        {
          id: 's3', name: '成分党研究者', code: 'SEG-03', size: 74, growth: 15.8, margin: 58, comp: 5, fit: 71,
          desc: '会查文献、看配比、扒工厂，是最难说服也最愿意免费传播的一群人。',
          age: '20–32 岁', city: '一线 / 新一线', job: '学生、研发、医美从业',
          scene: '新品研究、横向对比', motive: '配方逻辑说得通',
          tags: ['专业审视', '传播力强', '易挑刺']
        },
        {
          id: 's4', name: '换季急救型', code: 'SEG-04', size: 96, growth: 9.4, margin: 54, comp: 4, fit: 76,
          desc: '平时不用修护产品，一泛红就临时抱佛脚，购买集中在 3–4 月与 9–11 月。',
          age: '23–38 岁', city: '北方城市为主', job: '通勤白领',
          scene: '换季、出差、熬夜', motive: '快速压下去',
          tags: ['强季节', '低忠诚', '拉新入口']
        },
        {
          id: 's5', name: '男性理容新手', code: 'SEG-05', size: 41, growth: 28.9, margin: 61, comp: 2, fit: 48,
          desc: '剃须后泛红、出油，但不愿研究步骤，需要「一瓶搞定」的极简方案。',
          age: '22–35 岁', city: '一线 / 新一线', job: '互联网、销售',
          scene: '剃须后、健身后', motive: '简单有效',
          tags: ['蓝海', '教育成本高', '包装需中性']
        }
      ]
    },

    b2b: {
      key: 'b2b',
      name: '企业服务',
      short: '协作 SaaS',
      size: 396,
      cagr: 21.4,
      margin: 71,
      priceBand: [6000, 60000],
      aovMult: 1,
      supplyRatios: [.05, .04, .02, .01, .02, .10],
      funnel: { imp: 180000, ctr: 3.6, addCart: 28, pay: 16, rep: 8 },
      demo: {
        name: 'FLOWDESK', latin: 'FLOWDESK',
        product: '团队协作与项目管理系统',
        price: 3000,
        promise: '让每一个交付节点，都有人负责',
        audience: '50–300 人的创意与制造团队',
        pains: ['项目进度靠问', '文档散在五个工具里', '交付延期没人担责'],
        points: ['节点责任到人', '跨工具文档聚合', '延期自动预警'],
        competitors: ['飞书项目', 'Teambition', 'Monday.com']
      },
      search: [48, 51, 55, 52, 61, 66, 70, 68, 77, 85, 92, 88],
      channels: [
        { name: '内容 SEO', v: 28, roas: 3.8 },
        { name: '销售直销', v: 26, roas: 5.4 },
        { name: '渠道伙伴', v: 21, roas: 4.6 },
        { name: '行业活动', v: 15, roas: 2.7 },
        { name: '老客转介', v: 10, roas: 8.2 }
      ],
      sentiment: { pos: 44, neu: 41, neg: 15 },
      competitorsShare: [
        { name: '飞书项目', share: 29, color: '#E97845' },
        { name: 'Teambition', share: 18, color: '#D9B76A' },
        { name: 'Monday', share: 12, color: '#9AA8B7' },
        { name: '自研系统', share: 24, color: '#8FCB9A' },
        { name: '其他', share: 17, color: '#4A4238' }
      ],
      keywords: [
        { name: '项目管理系统', v: 92 }, { name: '交付管理', v: 68 }, { name: '替代 Excel', v: 74 },
        { name: '多项目并行', v: 61 }, { name: 'SaaS 选型', v: 55 }, { name: '私有化部署', v: 49 }
      ],
      signals: [
        { type: 'o', title: '中型制造企业开始为「交付可视化」付费', desc: '询盘中制造业占比从 12% 升至 27%。', conf: 79, act: '推出制造业交付模板与产线看板' },
        { type: 'o', title: '「替代 Excel」成为最强搜索入口', desc: '该词转化率是品类词的 2.4 倍。', conf: 82, act: '做 Excel 迁移工具与一键导入' },
        { type: 'r', title: '预算审批周期普遍拉长', desc: '平均决策周期从 42 天延长至 67 天。', conf: 74, act: '提供 30 天试点方案降低决策门槛' },
        { type: 'w', title: '大厂免费版挤压中小客户', desc: '20 人以下团队付费意愿下降 18%。', conf: 71, act: '上移客群至 50 人以上，主打交付责任' },
        { type: 'w', title: '私有化部署成为投标硬门槛', desc: '国企与制造业招标中 63% 要求私有化选项。', conf: 77, act: '补齐私有化交付与等保合规' }
      ],
      segments: [
        {
          id: 's1', name: '创意交付团队', code: 'SEG-01', size: 62, growth: 19.8, margin: 74, comp: 3, fit: 90,
          desc: '广告、设计、内容公司，项目多而杂，最痛的是「改稿改到没人记得版本」。',
          age: '20–50 人', city: '一线 / 新一线', job: '创意与内容公司',
          scene: '多客户并行、频繁改稿', motive: '版本与责任清晰',
          tags: ['决策快', '轻定制', '口碑传播']
        },
        {
          id: 's2', name: '中型制造企业', code: 'SEG-02', size: 118, growth: 28.4, margin: 68, comp: 2, fit: 72,
          desc: '订单交付链条长，跨部门扯皮严重，预算充足但要求私有化与本地服务。',
          age: '100–500 人', city: '长三角 / 珠三角', job: '制造与供应链',
          scene: '订单交付、产线协同', motive: '延期可预警',
          tags: ['高客单', '高壁垒', '重实施']
        },
        {
          id: 's3', name: '连锁零售运营', code: 'SEG-03', size: 54, growth: 24.1, margin: 69, comp: 3, fit: 66,
          desc: '总部与门店之间任务下发靠微信群，执行情况无法回收，需要「任务到店」。',
          age: '50–300 家门店', city: '全国', job: '连锁品牌总部',
          scene: '活动下发、门店巡检', motive: '执行可回收',
          tags: ['标准化', '可复制', '移动端优先']
        },
        {
          id: 's4', name: '远程分布式团队', code: 'SEG-04', size: 38, growth: 33.6, margin: 78, comp: 4, fit: 58,
          desc: '跨时区协作，工具栈已经很多，换工具的迁移成本是最大阻力。',
          age: '10–80 人', city: '全球', job: '科技与跨境',
          scene: '异步协作、跨时区交接', motive: '信息不丢',
          tags: ['高增速', '迁移成本高', '价格敏感低']
        },
        {
          id: 's5', name: '国企与事业单位', code: 'SEG-05', size: 96, growth: 8.2, margin: 62, comp: 4, fit: 34,
          desc: '流程规范、预算稳定，但采购周期长、要求信创适配，销售成本极高。',
          age: '200 人以上', city: '全国', job: '公共部门',
          scene: '年度采购、专项验收', motive: '合规与留痕',
          tags: ['规模大', '周期长', '门槛高']
        }
      ]
    }
  };

  /* ---------- 文案语料 ---------- */
  const TONES = [
    { key: 'sharp', name: '锋利', desc: '短句 · 对比 · 直给' },
    { key: 'pro', name: '专业', desc: '证据 · 参数 · 克制' },
    { key: 'warm', name: '亲和', desc: '场景 · 共情 · 轻' },
    { key: 'hype', name: '热血', desc: '感叹 · 挑战 · 节奏' },
    { key: 'calm', name: '克制', desc: '留白 · 陈述 · 不喊' }
  ];

  const FRAMEWORKS = [
    { key: 'aida', name: 'AIDA', steps: '注意 → 兴趣 → 欲望 → 行动' },
    { key: 'pas', name: 'PAS', steps: '问题 → 放大 → 方案' },
    { key: 'fab', name: 'FAB', steps: '属性 → 作用 → 利益' },
    { key: 'scqa', name: 'SCQA', steps: '情境 → 冲突 → 疑问 → 答案' }
  ];

  const CHANNELS = [
    { key: 'xhs', name: '小红书', len: '200–400 字', note: '标题钩子 + 体验叙述 + 标签' },
    { key: 'douyin', name: '抖音口播', len: '30–45 秒', note: '前三秒钩子 + 镜头提示' },
    { key: 'ecom', name: '电商详情页', len: '模块化', note: '主标题 + 卖点模块 + 促单' },
    { key: 'wechat', name: '公众号', len: '600–900 字', note: '标题 + 导语 + 三段式' },
    { key: 'moments', name: '朋友圈', len: '40–70 字', note: '两行短句 + 轻 CTA' },
    { key: 'web', name: '官网首屏', len: 'H1 + 副标', note: '一句话主张 + 行动按钮' }
  ];

  const HOOKS = {
    sharp: [
      '{pain}，不该是常态。',
      '别再忍「{pain}」了。',
      '「{pain}」这件事，{audience}忍了太久。',
      '如果{product}只解决一件事，我们希望是「{pain}」。',
      '{pain}不是你的问题，是产品的问题。',
      '把「{pain}」，从你的日常里删掉。'
    ],
    pro: [
      '关于「{pain}」，我们做了一次不太一样的尝试。',
      '{point}，不是口号，是一套可验证的标准。',
      '在{product}这件事上，我们把成本花在了看不见的地方。',
      '拆开来看：{product}真正影响体验的只有三个变量。',
      '我们复盘了 1,200 份用户反馈，「{pain}」被反复提到。'
    ],
    warm: [
      '遇到「{pain}」的时候，别急着将就。',
      '我们没那么厉害，只是把「{point}」做扎实了。',
      '给每一个「{pain}」的下午，一个温柔的解法。',
      '知道你忙，所以这件事我们替你多做了一点。',
      '{audience}的日常，我们想让它轻一点。'
    ],
    hype: [
      '受够了「{pain}」？那就换掉它。',
      '这一次，把「{pain}」彻底按在地上。',
      '不服就来对比：{point}，我们敢让你验。',
      '别再忍了，{audience}值得更好的{product}。',
      '如果只买一件{product}，就买能解决「{pain}」的那件。'
    ],
    calm: [
      '{product}应该是什么样？我们给了三个答案。',
      '少一点添加，多一点本来该有的样子。',
      '不制造焦虑，只解决「{pain}」。',
      '有些事不需要说太多，{point}就够了。',
      '关于{product}，我们只坚持了一件小事。'
    ]
  };

  /* 证据句：把卖点变成可感知的表达 */
  const PROOF_PATTERNS = [
    '「{point}」——这一条写进了产品标准，不是宣传语。',
    '关于「{point}」，我们没走捷径。',
    '「{point}」是这款产品最不容易被复制的部分。',
    '你可以在参数表里看到「{point}」，也能在第一次使用时感觉到。',
    '为了「{point}」，能省的地方都省了，唯独这里没有。'
  ];


  const CONTRAST = [
    '同类产品大多停在「看起来像」，我们更在意「用起来是」。',
    '市面上不缺{product}，缺的是愿意为细节多花成本的那一个。',
    '和{competitor}相比，我们少讲了一个故事，多做了两道工序。',
    '别人在比价格，我们在比「用完还想再买一次」的概率。',
    '不是所有{product}都值得被反复购买，这是我们的判断标准。'
  ];

  const CTAS = {
    xhs: ['链接放在评论区第一条，自己去看参数。', '想试的扣「1」，我按顺序发体验装。', '先收藏，换季的时候你会回来找这条。'],
    douyin: ['点左下角，今天下单送同款小样。', '评论区告诉我你最想解决哪个问题。', '先加购，今晚八点开价。'],
    ecom: ['立即下单，48 小时内发出。', '加入购物车，领 20 元新客券。', '选规格 → 加入购物车 → 结算，三步完成。'],
    wechat: ['如果你也在意这件事，文末有购买入口。', '把这篇文章转给那个总在{pain}的人。', '留言说说你的场景，我们会一条条看。'],
    moments: ['今天起，换个解法。', '需要的私我，给你留一份。', '试过再说，不合适可退。'],
    web: ['开始 30 天试用', '查看完整参数', '预约一次演示']
  };

  const HASHTAGS = [
    ['#好物分享', '#通勤日常', '#生活方式'],
    ['#真实测评', '#避雷指南', '#性价比'],
    ['#打工人自救', '#办公室好物', '#提升幸福感'],
    ['#成分党', '#理性消费', '#长期主义'],
    ['#新品试用', '#小众品牌', '#设计感']
  ];

  const TONE_OPENERS = {
    sharp: ['先说结论。', '不绕弯子。', '直接点。'],
    pro: ['先看数据。', '把问题拆开看。', '从三个维度说。'],
    warm: ['说件小事。', '最近有个感受。', '想和你聊聊。'],
    hype: ['注意，这条会改变你的选择。', '别划走。', '这次真的不一样。'],
    calm: ['事情是这样的。', '简单说。', '我们慢慢讲。']
  };

  /* ---------- 供应链 ---------- */
  const SUPPLY_DEFAULT = [
    { key: 'raw', name: '原料采购', cost: 2.4, lead: 12, risk: 2, alt: 3, note: '原叶茶 / 包材' },
    { key: 'prod', name: '代工生产', cost: 1.6, lead: 7, risk: 2, alt: 2, note: 'OEM 灌装' },
    { key: 'pack', name: '包装成型', cost: 1.1, lead: 5, risk: 3, alt: 1, note: '铝瓶印刷' },
    { key: 'wh', name: '仓储', cost: 0.5, lead: 3, risk: 1, alt: 4, note: '区域中心仓' },
    { key: 'logi', name: '干线物流', cost: 0.8, lead: 4, risk: 2, alt: 3, note: '常温干线' },
    { key: 'chan', name: '渠道分销', cost: 2.2, lead: 2, risk: 2, alt: 5, note: '便利店 / 电商' }
  ];

  const SUPPLIERS = [
    { name: 'A 厂 · 华东', dims: [88, 72, 80, 65, 90] },
    { name: 'B 厂 · 华南', dims: [76, 86, 68, 82, 78] },
    { name: 'C 厂 · 西南', dims: [82, 91, 74, 58, 70] }
  ];
  const SUPPLIER_DIMS = ['质量', '成本', '交期', '柔性', '合规'];

  /* ---------- 战略 ---------- */
  const ANSOFF = {
    penetration: {
      name: '市场渗透', en: 'PENETRATION', axis: '现有产品 × 现有市场',
      desc: '在已有市场里抢更多份额：提频次、抢货架、打竞品替换。',
      plays: ['提高单店 SKU 陈列面，抢占冷柜第二层', '做「整箱订阅」，把随机购买变成周期复购', '针对竞品用户做盲测对比，主打替换'],
      risk: '低', horizon: '0–6 个月'
    },
    development: {
      name: '市场开发', en: 'DEVELOPMENT', axis: '现有产品 × 新市场',
      desc: '把已验证的产品带到新人群或新地域，复制而非改造。',
      plays: ['进入企业茶水间 / 办公场景集采', '复制到新一线城市重点商圈', '开发健身、轻食渠道的联名组合'],
      risk: '中', horizon: '3–9 个月'
    },
    product: {
      name: '产品延展', en: 'PRODUCT', axis: '新产品 × 现有市场',
      desc: '向老客卖新东西：同场景延展规格、口味或周边。',
      plays: ['推出 350ml 小规格，覆盖下午二次消费', '做季节限定口味，制造复购理由', '延展到茶点 / 茶具，提升客单'],
      risk: '中', horizon: '4–10 个月'
    },
    diversify: {
      name: '多元进入', en: 'DIVERSIFY', axis: '新产品 × 新市场',
      desc: '进入完全陌生的产品与市场，资源消耗最大，只做小步验证。',
      plays: ['以子品牌试水能量饮料，独立团队运营', '与健身房做联合品牌，先跑 3 家门店', '用众筹验证新品，不压库存'],
      risk: '高', horizon: '9–18 个月'
    }
  };

  const P4 = {
    product: ['把「0 糖」做成可验证标准，而非口号', '包装正面放配料表，减少解释成本', '推出 350ml 尝鲜装降低首试门槛'],
    price: ['主力价格带 9–12 元，高于竞品 15% 但可解释', '整箱订阅价打到 8.5 元/瓶', '不做 9.9 价格战，改送同款小样'],
    place: ['核心便利店 + 即时零售双轨，30 分钟可达', '写字楼无人货架做场景补充', '电商只做整箱与礼盒，避免价格冲突'],
    promotion: ['内容主攻「下午三点」场景，不做泛种草', '与健身 / 轻食账号做交叉背书', '私域做 21 天复购提醒，不频繁打扰']
  };

  const BUDGET_CHANNELS = [
    { key: 'content', name: '内容种草', roas: 2.4, cpm: 38 },
    { key: 'feed', name: '信息流', roas: 1.9, cpm: 26 },
    { key: 'search', name: '搜索', roas: 4.6, cpm: 62 },
    { key: 'private', name: '私域', roas: 6.2, cpm: 12 },
    { key: 'offline', name: '线下陈列', roas: 3.1, cpm: 0 }
  ];

  const PLAN = [
    { phase: '验证期', weeks: 'W1–W4', tasks: [
      { t: '锁定 1 个主攻细分 + 1 个次攻细分', d: '用四维加权打分定案，写成一页纸' },
      { t: '产出 12 条场景化内容，做小流量测试', d: '单条预算 ≤ 3000 元，看 3 秒完播与收藏率' },
      { t: '完成 30 家核心门店的首轮铺货', d: '优先选靠近写字楼的便利店' }
    ]},
    { phase: '放量期', weeks: 'W5–W8', tasks: [
      { t: '把跑赢基准的内容复制到 3 个相似人群包', d: 'CTR 高于均值 1.5 倍即进入放量池' },
      { t: '上线整箱订阅，测试复购价敏感度', d: '两档定价 A/B，观察 30 天复购' },
      { t: '补齐内容到转化的最短路径', d: '每条内容只留一个动作，不做多按钮' }
    ]},
    { phase: '收割期', weeks: 'W9–W12', tasks: [
      { t: '把预算集中到 ROAS > 3 的两个渠道', d: '低于 1.5 的渠道直接停投' },
      { t: '启动老客转介，给双向奖励', d: '老客得新品，新客得首单券' },
      { t: '复盘单瓶毛利与获客成本，决定是否扩区域', d: 'CAC 回收期 > 6 个月则暂缓' }
    ]}
  ];

  const AXES = [
    { key: 'price-health', x: ['低价', '高价'], y: ['纵享', '健康'], xLabel: '价格带', yLabel: '健康感' },
    { key: 'mass-niche', x: ['大众', '小众'], y: ['传统', '新锐'], xLabel: '受众广度', yLabel: '品牌调性' },
    { key: 'func-emo', x: ['功能', '情感'], y: ['日常', '仪式'], xLabel: '价值主张', yLabel: '使用场景' }
  ];

  global.DATA = {
    INDUSTRIES, TONES, FRAMEWORKS, CHANNELS,
    HOOKS, PROOF_PATTERNS, CONTRAST, CTAS, HASHTAGS, TONE_OPENERS,
    SUPPLY_DEFAULT, SUPPLIERS, SUPPLIER_DIMS,
    ANSOFF, P4, BUDGET_CHANNELS, PLAN, AXES
  };
})(window);
