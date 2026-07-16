import { useCallback, useEffect, useRef, useState } from 'react'
import { TextCurtain } from './TextCurtain'

type Building = {
  id: string
  name: string
  description: string
  image: string
  shadow: string
  imageClass: string
  navImage: string
  tapestryText: string
  detailParagraphs: string[]
}

const BUILDING_DETAILS = {
  tiantan: [
    '天坛位于北京城南，是明清两代皇帝祭天、祈谷的重要礼仪建筑群。建筑沿南北轴线展开，以祈年殿、皇穹宇和圜丘坛为核心，在开阔的古柏之间形成庄严而宁静的空间秩序。',
    '祈年殿采用圆形三重檐结构，深蓝色琉璃瓦象征苍穹，层层收拢的屋顶托起鎏金宝顶，仿佛天地之间升起的一座祭坛。',
    '圜丘坛以圆形台面和严谨的尺度对应古人“天圆地方”的宇宙观，回音壁、三音石等声学现象，又让声音在石墙与甬道之间产生奇妙回响。',
    '天坛不仅展现了中国古代木构建筑的精湛技艺，也凝聚着古人敬畏自然、顺应四时、祈愿风调雨顺的朴素愿望。走入其中，蓝瓦、红墙、古柏与天空彼此映照，礼制的庄重逐渐化为一种安静而辽阔的东方意境。',
  ],
  gugong: [
    '故宫坐落于北京中轴线中心，是明清两代的皇家宫殿，也是中国现存规模宏大、保存完整的古代木构建筑群。宫城以南北中轴为骨架，宫门、殿宇、庭院层层展开，形成严谨而清晰的空间秩序。',
    '太和殿、中和殿、保和殿构成外朝核心，承载典礼与朝会；乾清宫、交泰殿、坤宁宫位于内廷，记录着皇家生活的日常。',
    '金黄色琉璃瓦象征尊贵，朱红宫墙带来庄重而热烈的视觉感受，汉白玉台基则托起层叠殿宇，使建筑显得稳重而威严。屋脊上的瑞兽、檐下的斗拱、门窗间的彩画，都蕴含着等级制度与吉祥寓意。',
    '故宫不仅是一座宫殿，也是一部由木石、色彩与空间写成的历史。穿过深长宫门，风从屋脊滑入庭院，昔日钟鼓、朝仪与无数人物的命运，仿佛仍在红墙之间留下回声。',
  ],
  tengwangge: [
    '滕王阁坐落于江西南昌赣江之滨，始建于唐代，因王勃的《滕王阁序》而名传千古，与黄鹤楼、岳阳楼并称江南三大名楼。',
    '楼阁依江而立，朱柱碧瓦，重檐层叠，舒展的翼角向四方挑起，远望如一只停驻水岸的巨鸟。建筑通过高大的台基、错落的屋顶与繁复的斗拱形成向上的气势，檐下彩画、雕花门窗和层层回廊，又为雄伟的外观增添细腻与华美。',
    '登楼远眺，赣江水色、沙洲帆影与南昌城郭尽收眼底，晴日可见长天开阔，黄昏则有霞光沿飞檐缓缓铺开。千百年来，滕王阁屡经兴废，又在不断重建中延续着最初的文化精神。',
    '它不仅是一座临江楼阁，更是一处由建筑、山水与文学共同构成的人文地标。“落霞与孤鹜齐飞，秋水共长天一色”的意境，也在每一次登临与远望中重新发生。',
  ],
  huipai: [
    '徽派建筑主要分布于古徽州地区，是徽州山水、宗族文化与商旅生活共同孕育出的传统建筑形式。最鲜明的特征，是粉白墙面、青黑瓦顶和高低错落的马头墙。',
    '远望时，屋脊沿山势层层起伏，黑白分明的轮廓像一幅展开在村落间的水墨画。住宅多围绕天井组织空间，高墙围合院落，天光与雨水从屋顶之间落入中央，使幽深的室内保持通风与采光。',
    '马头墙既能阻隔火势，也形成富有节奏的天际线。门楼、梁枋、窗棂和祠堂中常见砖雕、木雕与石雕，人物故事、花鸟瑞兽被匠人细致刻入建筑，让寻常居所承载家族记忆与美好愿望。',
    '徽派建筑讲究顺应山形水势，村落通常依山而建、临水展开，巷道、古桥、祠堂与民居彼此相连。烟雨落下时，白墙映水、黛瓦含烟，建筑便与远山、溪流和云雾融为一体。',
  ],
} as const

const TENGWANGGE_CURTAIN_TEXT = [
  '赣江从城南缓缓铺开，清晨的水汽沿石阶升起，第一线日光先照见檐角铜铃，再落到层叠的青瓦与朱柱之间。',
  '楼阁临江而立，重檐向四方舒展，远望如一只停在水岸的巨鸟，近看则见斗拱相衔，梁枋上的彩绘在阴影中仍有温度。',
  '少年王勃赴宴登临，胸中山河忽然与眼前秋色相遇，笔锋从洪都故郡起势，将星分翼轸、地接衡庐写入一席风云。',
  '秋水并不急着奔流，它把长天完整收进波心；落霞也并非孤独，远处飞鸟掠过江渚，留下转瞬即逝却流传千年的剪影。',
  '风穿过高阁时先轻后重，帘幕微动，杯中酒面荡开细纹，宾朋的谈笑与舟子号声隔着水岸相和，像两段遥远的曲调。',
  '登楼向西，可见暮色压低群山；回望城郭，街巷灯火次第亮起，屋脊与桥影在烟霭里相接，江面因此显得更加开阔。',
  '画栋承接飞云，珠帘映照暮雨，木构的纹理保留着匠人手掌的方向，每一道榫卯都在无声支撑楼阁向上的姿态。',
  '藻井深处藏着旋转的秩序，红、青、金诸色随光线变换浓淡；人在其下仰望，会觉得一方屋顶也可以容纳星辰。',
  '台基经过无数脚步磨蚀，石面边缘已经圆润，雨水从栏杆滴落，沿旧痕汇成细线，仿佛替往来行旅记下年月。',
  '江上的舟楫顺流而下，桅杆从楼前缓慢移过；船歌被风折成断续的回声，到达高处时，只剩温柔而悠长的尾音。',
  '黄昏最适合凭栏，斜阳为每层飞檐镶上金边，柱间阴影逐渐加深，楼阁一半仍在人间烟火里，一半已经进入诗境。',
  '月上东山之后，水面转为银白，远处渔火与城中灯市彼此呼应，偶有夜鸟掠过檐下，惊动一串清脆而短促的铃声。',
  '楼阁曾历风雨，也曾在兵火与洪水之后重整形貌，每一次修葺都不是简单复原，而是让旧日精神重新找到可以栖身的木石。',
  '檐角的曲线因此连接着许多时代，唐人的意气、宋人的题咏、明清的宴游与今日的登临，都在同一阵江风里短暂相逢。',
  '有人为名篇而来，有人为江景驻足，也有人只是沿阶缓行；当视线越过栏杆，每个人都会在广阔水天前放慢自己的声音。',
  '江右文脉并不只停留在碑刻与书卷，它也存在于渡口方言、船工节拍、雨后泥土气息，以及城市对一座古阁长久的守望。',
  '晨钟从远寺传来，暮鼓又在另一岸回应，楼中空间随声波轻轻震动，柱梁仿佛也记得这些日复一日的时辰。',
  '春日江水丰盈，夏夜雷雨迅疾，深秋芦花泛白，冬晨薄霜覆瓦；四季更迭不断改变楼阁的颜色，却没有改变它临江远眺的姿势。',
  '今日城市高楼已在远处生长，车流与灯带沿江延伸，古阁仍以舒展的飞檐调节天际线，让过去与当下保持从容的距离。',
  '当最后一位游人走下台阶，晚风仍在栏杆之间往复，江水带走白日喧响，只把秋水长天的意象留在夜色深处继续回旋。',
  '临江一侧的长廊最先听见潮声，木栏在湿润空气里散出淡淡清香，檐下悬铃被风轻推，声音清亮得像刚研开的墨。',
  '拾级而上，每一层视野都比前一层更远：近处是沙洲与渡船，中段是连绵城郭，天边才轮到青山慢慢显出轮廓。',
  '阁中窗棂把江景分成大小不同的画幅，行人稍移一步，云影、帆影和岸边树色便重新组合，仿佛长卷正在眼前舒展。',
  '雨来之前，水鸟贴着江面低飞，风把湿气送入柱廊；片刻后瓦沟齐鸣，密集雨线在楼外织成一层透明的帘。',
  '雨歇时朱漆更显沉静，青瓦被洗得发亮，檐口不断落下水珠，石阶旁积起一小片天空，倒映着游客匆匆经过的衣角。',
  '初登高阁的人常在转角停步，不是因为阶梯漫长，而是忽然看见赣水浩荡，原本拥挤的心绪也随江面一同打开。',
  '宴席早已散去，昔日歌吹却没有完全消失；它们藏在匾额题字的顿挫里，也藏在后人朗诵名篇时自然放慢的声调中。',
  '一篇序文让短暂相逢拥有了漫长回声，才华、际遇与离别在字句间彼此照亮，使这座楼阁从地理坐标成为共同记忆。',
  '高朋满座的热烈之后，文章仍写到关山难越与萍水相逢；正因为欢宴里含着清醒，千年以后读来才依旧动人。',
  '阁前古木在盛夏投下浓荫，蝉声一阵高过一阵，游人靠着石栏小憩，手中折扇带起的微风与江风短暂相遇。',
  '到了深秋，江岸芦苇把颜色让给天空，雁阵从楼顶掠向南方，人的目光追随良久，直到飞影融进淡青色的远岫。',
  '冬日薄雾压住水面，楼阁的上层先从雾中显露，继而是飞檐、栏杆与台基，像一幅被晨光逐笔完成的工笔画。',
  '春雷唤醒江畔草木，檐下燕子衔泥来去，它们并不理会楼阁经历过多少兴废，只依旧选择安稳的梁间筑巢。',
  '匠人校正梁柱时会反复端详榫口，木料纤维决定落凿的轻重；看似宏阔的楼阁，最终仍由无数细小而准确的判断托起。',
  '彩画修复讲究沿用旧法，矿物颜色一层层薄施，既不能遮去岁月留下的痕迹，也要让纹样重新获得清晰呼吸。',
  '栏板上的云纹沿木面回转，花草、瑞兽与水波各守其位，装饰并非喧闹堆叠，而是在秩序中寄托安宁愿望。',
  '站在楼心向四面望去，柱网像稳定的节拍划分空间，开敞处迎风纳景，幽深处收声聚气，动静因此各得其所。',
  '晨雾中的城市尚未完全醒来，清洁街道的人推车经过阁下，第一班渡船划破水面，日常生活为古迹添上新的时间刻度。',
  '正午阳光落得笔直，檐影缩成整齐的墨线，铜饰微微发亮；此时江风最足，衣袖与旗幡都朝同一方向舒展。',
  '傍晚游船亮起灯火，水波将光点拉成长线，楼阁的倒影在其中轻轻摇散，又随着江面平静重新聚拢。',
  '夜深之后，远桥只剩一列柔光，阁身轮廓沉入靛蓝天幕；偶尔传来的汽笛低沉悠远，使檐铃显得更加轻盈。',
  '有人在窗边写生，用淡墨反复寻找飞檐的弧度；有人倚栏记下几句短诗，还有孩子数着江上的船，不肯太早离开。',
  '讲解声从一层传到另一层，历史不再只是年份，它随着脚步变成可以触摸的柱础、可以仰望的梁架和可以听见的风。',
  '旧照片保存着不同年代的楼影，岸线、树木与服饰不断变化，唯有登高望远的姿势相似，像一条不曾中断的线索。',
  '水位涨落在台基附近留下深浅痕迹，管理者据此巡查木石，防潮、修瓦、补漆，每一项细事都在延续宏大的文化记忆。',
  '节庆时鼓乐从广场响起，红灯沿廊檐铺开，人群的笑语汇入江风；热闹过后，楼阁又恢复平日端庄从容的神情。',
  '远客带走一张楼阁剪影，本地人则把它视作归途标记；列车或船只接近南昌时，看见熟悉飞檐，便知道家乡已不远。',
  '诗中的景象并未被固定在过去，每一次云起、霞落、鸟飞和水阔，都让那组古老意象重新发生，成为当下亲眼所见。',
  '所谓人杰地灵，不只是对往昔人物的赞叹，也指一方水土持续滋养语言、技艺与胸襟，使后来者仍愿意在这里创造。',
  '楼阁给城市留下一处向上的停顿，人们从忙碌街道进入层层檐影，再把目光交给江天，短暂获得比日常更辽阔的尺度。',
  '当风从北面转来，檐铃的音高会悄然改变，近处清脆，远处模糊，数十枚铃仿佛以疏密不一的笔触写下一行行声纹。',
  '木门开合发出低沉回响，与脚步声、衣料摩擦声和窗外水声叠在一起，构成这座建筑每天都不相同的细微乐章。',
  '从江心回望，高阁被岸边树木托起，层层屋檐逐级收拢，灯光从窗格透出，像一枚安静落在赣水之畔的印章。',
  '若把白日的壮阔交给远眺，那么夜晚更适合聆听：潮声抵达石岸，风绕过柱廊，城市的喧响在高处渐渐变得柔和。',
  '千年名篇并未替楼阁说尽一切，新的季节、新的行旅和新的城市天际仍在续写；每一次登临，都是未完长卷中的一笔。',
  '离开前再回头，飞檐恰好切过暮云，朱柱沉入树影，江面保留最后一线亮光；人虽走远，开阔之感仍在心中停留。',
].join('')

const buildings: Building[] = [
  {
    id: 'tiantan',
    name: '天坛',
    description: '蓝瓦映天，圆融静穆，展现古人对天地秩序的敬畏。',
    image: '/assets/tiantan.png?v=20260715-2',
    shadow: '/assets/tiantan-shadow.svg',
    imageClass: 'architecture--tiantan',
    navImage: '/assets/nav-tiantan.png',
    tapestryText: '圜丘承天，祈年殿的蓝瓦把苍穹收进层层檐影。风绕金顶而过，礼乐与四时在圆融的秩序里回响。古人仰观星辰，以一座坛敬畏天地，也把天圆地方的愿望留给岁月。',
    detailParagraphs: [...BUILDING_DETAILS.tiantan],
  },
  {
    id: 'gugong',
    name: '故宫',
    description: '金瓦朱墙层层铺展，凝聚东方礼制与皇家气韵。',
    image: '/assets/gugong.png?v=20260715-2',
    shadow: '/assets/gugong-shadow.svg',
    imageClass: 'architecture--gugong',
    navImage: '/assets/nav-gugong.png',
    tapestryText: '晨光越过紫禁城阙，金瓦与朱墙层层铺展。九重宫门收拢着礼序，风从太和殿的龙脊滑落，穿过漫长甬道。宫墙记得钟鼓，也记得无数步履在岁月深处留下的回声。',
    detailParagraphs: [...BUILDING_DETAILS.gugong],
  },
  {
    id: 'tengwangge',
    name: '滕王阁',
    description: '飞檐临江，诗意与楼阁相映，承载千年人文风雅。',
    image: '/assets/tengwangge.png?v=20260715-2',
    shadow: '/assets/tengwangge-shadow.svg',
    imageClass: 'architecture--tengwangge',
    navImage: '/assets/nav-tengwangge.png',
    tapestryText: TENGWANGGE_CURTAIN_TEXT,
    detailParagraphs: [...BUILDING_DETAILS.tengwangge],
  },
  {
    id: 'huipai',
    name: '徽派',
    description: '粉墙黛瓦映山水，马头墙里藏着徽州的诗意与风骨。',
    image: '/assets/huipai.png?v=20260715-2',
    shadow: '/assets/huipai-shadow.svg',
    imageClass: 'architecture--huipai',
    navImage: '/assets/nav-huipai.png',
    tapestryText: '粉墙黛瓦隐入徽州烟雨，马头墙在山水之间起伏。天井收下一方光，青石巷留住檐前细雨，木雕的纹样把家族往事藏进梁枋。远山入宅，清溪绕村，寻常日子也渐渐有了水墨的气韵。',
    detailParagraphs: [...BUILDING_DETAILS.huipai],
  },
]

function NavCard({ building, direction, onSelect }: {
  building: Building
  direction: 'previous' | 'next'
  onSelect: () => void
}) {
  return (
    <button
      className={`nav-card nav-card--${direction}`}
      type="button"
      aria-label={`查看${building.name}`}
      onClick={onSelect}
    >
      <img className="nav-card__slice" src={building.navImage} alt="" draggable="false" />
    </button>
  )
}

function BuildingDialog({ building, onClose }: { building: Building; onClose: () => void }) {
  return (
    <div
      className="building-dialog"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onTouchStart={(event) => event.stopPropagation()}
      onTouchEnd={(event) => event.stopPropagation()}
    >
      <section
        className="building-dialog__paper"
        role="dialog"
        aria-modal="true"
        aria-labelledby="building-dialog-title"
      >
        <button className="building-dialog__close" type="button" aria-label="关闭建筑介绍" onClick={onClose}>
          <span aria-hidden="true">×</span>
        </button>
        <header className="building-dialog__header">
          <h2 id="building-dialog-title">{building.name}</h2>
          <img src="/assets/modal-title-brush.svg" alt="" aria-hidden="true" />
        </header>
        <div className="building-dialog__content" tabIndex={0}>
          {building.detailParagraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <div className="building-dialog__fade" aria-hidden="true" />
      </section>
    </div>
  )
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [direction, setDirection] = useState<'left' | 'right'>('right')
  const [detailOpen, setDetailOpen] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const active = buildings[activeIndex]

  const select = useCallback((nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= buildings.length || nextIndex === activeIndex) return
    setDetailOpen(false)
    setDirection(nextIndex > activeIndex ? 'right' : 'left')
    setActiveIndex(nextIndex)
  }, [activeIndex])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && detailOpen) {
        setDetailOpen(false)
        return
      }
      if (detailOpen) return
      if (event.key === 'ArrowLeft') select(activeIndex - 1)
      if (event.key === 'ArrowRight') select(activeIndex + 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIndex, detailOpen, select])

  return (
    <main
      className="gallery"
      aria-label="中国古风建筑画廊"
      onTouchStart={(event) => {
        if (!detailOpen) touchStartX.current = event.touches[0].clientX
      }}
      onTouchEnd={(event) => {
        if (detailOpen) return
        if (touchStartX.current === null) return
        const distance = event.changedTouches[0].clientX - touchStartX.current
        if (Math.abs(distance) > 45) select(activeIndex + (distance < 0 ? 1 : -1))
        touchStartX.current = null
      }}
    >
      <nav className="gallery__nav" aria-label="相邻建筑">
        {activeIndex > 0 && (
          <NavCard building={buildings[activeIndex - 1]} direction="previous" onSelect={() => select(activeIndex - 1)} />
        )}
        {activeIndex < buildings.length - 1 && (
          <NavCard building={buildings[activeIndex + 1]} direction="next" onSelect={() => select(activeIndex + 1)} />
        )}
      </nav>

      <section
        className={`gallery__scene gallery__scene--${direction}`}
        key={active.id}
        aria-labelledby={`${active.id}-title`}
      >
        <div className="architecture-wrap">
          <TextCurtain text={active.tapestryText} buildingId={active.id} />
          <img className={`architecture ${active.imageClass}`} src={active.image} alt="" draggable="false" />
          <img className={`architecture-shadow architecture-shadow--${active.id}`} src={active.shadow} alt="" draggable="false" />
          <button
            className="architecture-trigger"
            type="button"
            aria-label={`查看${active.name}建筑介绍`}
            onClick={() => setDetailOpen(true)}
          />
        </div>

        <div className="gallery__copy">
          <img className="gallery__divider" src="/assets/divider-line.svg" alt="" />
          <h1 id={`${active.id}-title`}>{active.name}</h1>
          <p>{active.description}</p>
        </div>
      </section>

      {detailOpen && <BuildingDialog building={active} onClose={() => setDetailOpen(false)} />}

    </main>
  )
}
