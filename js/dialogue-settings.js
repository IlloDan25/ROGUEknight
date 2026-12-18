const STORAGE_KEY = 'rogueknight-dialogue-settings';

const DEFAULT_SETTINGS = {
  language: 'es',
  speed: 'normal',
  keys: {
    skill1: 'Digit1',
    skill2: 'Digit2',
    skill3: 'Digit3',
    skill4: 'Digit4',
    inventory: 'KeyI',
    parry: 'Space',
    dialogue: 'Enter',
  },
};

const LANGUAGE_TAGS = {
  es: 'es',
  en: 'en',
  ja: 'ja',
  zh: 'zh-CN',
};

const SPEEDS = {
  slow: { characterDelay: 28, readingMultiplier: 1.5 },
  normal: { characterDelay: 12, readingMultiplier: 1 },
  fast: { characterDelay: 3, readingMultiplier: .55 },
};

const EXACT_TRANSLATIONS = {
  'El Libro se abre por completo. Vanitas entra en frenesí.': {
    en: 'The Book opens completely. Vanitas enters a frenzy.',
    ja: '本が完全に開く。ヴァニタスは狂乱状態に入る。',
    zh: '魔导书完全展开。瓦尼塔斯陷入狂乱。',
  },
  'El frenesí se apaga. Vanitas vuelve a dominar el Libro.': {
    en: 'The frenzy fades. Vanitas regains control of the Book.',
    ja: '狂乱が収まり、ヴァニタスは本を再び制御する。',
    zh: '狂乱消退，瓦尼塔斯重新掌控魔导书。',
  },
  'Ya has aprendido todas las habilidades disponibles.': {
    en: 'You have learned every available skill.',
    ja: '習得可能なスキルをすべて覚えた。',
    zh: '你已学会所有可用技能。',
  },
  'El Caballero recuperó MP.': {
    en: 'The Knight recovered MP.',
    ja: '騎士はMPを回復した。',
    zh: '骑士恢复了MP。',
  },
  'Vanitas no puede adoptar esa forma.': {
    en: 'Vanitas cannot take that form.',
    ja: 'ヴァニタスはその姿に変身できない。',
    zh: '瓦尼塔斯无法变成那个形态。',
  },
  '¡Pero falló!': {
    en: 'But it missed!',
    ja: 'しかし、攻撃は外れた！',
    zh: '但是攻击落空了！',
  },
  'El humo tapa la silueta de Vanitas.': {
    en: 'Smoke conceals Vanitas’s silhouette.',
    ja: '煙がヴァニタスの姿を覆い隠す。',
    zh: '烟雾遮住了瓦尼塔斯的身影。',
  },
  'Solaris jura combatir bajo la luz sagrada.': {
    en: 'Solaris swears to fight beneath the sacred light.',
    ja: 'ソラリスは聖なる光の下で戦うと誓った。',
    zh: 'Solaris发誓在圣光之下战斗。',
  },
  'Solaris jura protegerse tras el Bastión del Señor.': {
    en: "Solaris swears to protect himself behind the Lord's Bastion.",
    ja: 'ソラリスは主の砦のもとで身を守ると誓った。',
    zh: 'Solaris发誓以领主壁垒守护自身。',
  },
  'Jeanne abraza el poder destructivo de la Torre.': {
    en: 'Jeanne embraces the destructive power of the Tower.',
    ja: 'ジャンヌは塔の破壊の力を受け入れた。',
    zh: 'Jeanne拥抱了高塔的毁灭之力。',
  },
  'Jeanne sigue la luz de la Estrella.': {
    en: 'Jeanne follows the light of the Star.',
    ja: 'ジャンヌは星の光に従った。',
    zh: 'Jeanne追随星辰之光。',
  },
  'La suerte vuelve a sonreírle a Varek.': {
    en: 'Luck smiles on Varek once again.',
    ja: 'ヴァレクに再び幸運が微笑んだ。',
    zh: '幸运再次眷顾瓦雷克。',
  },
  'La sangre de Baskerville despierta en Varek.': {
    en: 'The blood of Baskerville awakens within Varek.',
    ja: 'バスカヴィルの血がヴァレクの中で目覚めた。',
    zh: '巴斯克维尔之血在瓦雷克体内苏醒。',
  },
  'La Bendición afina tus herramientas.': {
    en: 'The Blessing sharpens your tools.',
    ja: '祝福があなたの道具を研ぎ澄ませた。',
    zh: '祝福强化了你的工具。',
  },
  'La Maldición deja que el Libro escriba contigo.': {
    en: 'The Curse lets the Book write alongside you.',
    ja: '呪いは本にあなたと共に書くことを許した。',
    zh: '诅咒让魔导书与你一同书写。',
  },
  'El Jefe roba la mejora: gana 3 de ataque y tú quedas maldito.': {
    en: 'The Boss steals the buff: it gains 3 attack and curses you.',
    ja: 'ボスは強化を奪い、攻撃力を3得てあなたに呪いをかけた。',
    zh: '首领夺走了增益，攻击力提高3点，并诅咒了你。',
  },
  'El Jefe absorbe la tinta: gana 10 de ataque y la mejora queda maldita.': {
    en: 'The Boss absorbs the ink: it gains 10 attack and curses the buff.',
    ja: 'ボスはインクを吸収し、攻撃力を10得て強化を呪いに変えた。',
    zh: '首领吸收了墨水，攻击力提高10点，并将增益转化为诅咒。',
  },
  'El Jefe roba la Carta sangrienta: gana 3 de ataque y te maldice.': {
    en: 'The Boss steals the Blood Letter: it gains 3 attack and curses you.',
    ja: 'ボスは血の手紙を奪い、攻撃力を3得てあなたに呪いをかけた。',
    zh: '首领夺走了血之信札，攻击力提高3点，并诅咒了你。',
  },
  'El Libro no consigue reescribir a un jefe ni mantener otro aliado.': {
    en: 'The Book cannot rewrite a boss or keep another ally.',
    ja: '本はボスを書き換えたり、仲間を二人維持したりできない。',
    zh: '魔导书无法改写首领，也无法同时维持另一名伙伴。',
  },
  '¡El jefe te entrega un pergamino extra!': {
    en: 'The boss gives you an extra scroll!',
    ja: 'ボスが追加の巻物をくれた！',
    zh: '首领额外给了你一张卷轴！',
  },
  '¡La pluma de fénix te devolvió a la vida!': {
    en: 'The Phoenix Feather brought you back to life!',
    ja: 'フェニックスの羽があなたを蘇らせた！',
    zh: '凤凰羽毛让你复活了！',
  },
  '¡Has derrotado al Tarrasque!\n¡Superaste las 100 rondas!': {
    en: 'You defeated the Tarrasque!\nYou survived all 100 rounds!',
    ja: 'タラスクを倒した！\n全100ラウンドを生き抜いた！',
    zh: '你击败了塔拉斯克！\n你成功闯过了100回合！',
  },
  '¡El Caballero recuperó MP!': {
    en: 'The Knight recovered MP!',
    ja: '騎士はMPを回復した！',
    zh: '骑士恢复了MP！',
  },
};

const TEMPLATE_TRANSLATIONS = [
  {
    pattern: /^¡Comienza la aventura! (.+) bloquea el camino\.$/,
    render: (match, language) => ({
      en: `The adventure begins! ${match[1]} blocks the way.`,
      ja: '冒険が始まる！' + match[1] + 'が道を塞いでいる。',
      zh: '冒险开始了！' + match[1] + '挡住了去路。',
    })[language],
  },
  {
    pattern: /^¡(.+) fue derrotado!$/,
    render: (match, language) => ({
      en: `${match[1]} was defeated!`,
      ja: match[1] + 'を倒した！',
      zh: '击败了' + match[1] + '！',
    })[language],
  },
  {
    pattern: /^¡(.+) usó (.+)!$/,
    render: (match, language) => ({
      en: `${match[1]} used ${match[2]}!`,
      ja: match[1] + 'は' + match[2] + 'を使った！',
      zh: match[1] + '使用了' + match[2] + '！',
    })[language],
  },
  {
    pattern: /^¡Has descifrado un pergamino!\n¡Aprendiste: (.+)!$/,
    render: (match, language) => ({
      en: `You deciphered a scroll!\nYou learned: ${match[1]}!`,
      ja: `巻物を解読した！\n${match[1]}を習得した！`,
      zh: `你解读了一张卷轴！\n你学会了：${match[1]}！`,
    })[language],
  },
  {
    pattern: /^¡(.+) cae dormido durante (\d+) turnos\.$/,
    render: (match, language) => ({
      en: `${match[1]} falls asleep for ${match[2]} turns.`,
      ja: match[1] + 'は' + match[2] + 'ターン眠りについた。',
      zh: match[1] + '陷入沉睡，持续' + match[2] + '回合。',
    })[language],
  },
  {
    pattern: /^¡(.+) queda afectado por (.+)!$/,
    render: (match, language) => ({
      en: `${match[1]} is afflicted with ${match[2]}!`,
      ja: match[1] + 'は' + match[2] + '状態になった！',
      zh: match[1] + '受到了' + match[2] + '影响！',
    })[language],
  },
  {
    pattern: /^¡(.+) se prepara!\nPulsa, toca o usa (.+) para hacer parry\.$/,
    render: (match, language) => ({
      en: `${match[1]} is preparing!\nPress, tap, or use ${match[2]} to parry.`,
      ja: match[1] + 'が構えている！\nクリックまたは' + match[2] + 'でパリィ。',
      zh: match[1] + '正在蓄势！\n按下、点击或使用' + match[2] + '进行弹反。',
    })[language],
  },
  {
    pattern: /^La pluma de fénix devuelve a (.+) a la pelea\.$/,
    render: (match, language) => ({
      en: `The Phoenix Feather brings ${match[1]} back into the fight.`,
      ja: 'フェニックスの羽が' + match[1] + 'を戦いに復帰させた。',
      zh: '凤凰羽毛让' + match[1] + '重返战斗。',
    })[language],
  },
  {
    pattern: /^(.+) recuperó (\d+) de vida\.$/,
    render: (match, language) => ({
      en: `${match[1]} recovered ${match[2]} health.`,
      ja: match[1] + 'はHPを' + match[2] + '回復した。',
      zh: match[1] + '恢复了' + match[2] + '点生命值。',
    })[language],
  },
  {
    pattern: /^(.+) recupera (\d+) PV con la luz de la Estrella\.$/,
    render: (match, language) => ({
      en: `${match[1]} recovers ${match[2]} HP with the light of the Star.`,
      ja: match[1] + 'は星の光でHPを' + match[2] + '回復した。',
      zh: match[1] + '借助星辰之光恢复了' + match[2] + '点生命值。',
    })[language],
  },
  {
    pattern: /^(.+) recuperó (\d+) de maná\.$/,
    render: (match, language) => ({
      en: `${match[1]} recovered ${match[2]} mana.`,
      ja: match[1] + 'はマナを' + match[2] + '回復した。',
      zh: match[1] + '恢复了' + match[2] + '点法力。',
    })[language],
  },
  {
    pattern: /^¡(.+) quedó aturdido!$/,
    render: (match, language) => ({
      en: `${match[1]} is stunned!`,
      ja: match[1] + 'は気絶した！',
      zh: match[1] + '被击晕了！',
    })[language],
  },
  {
    pattern: /^(.+) empieza a sangrar\.$/,
    render: (match, language) => ({
      en: `${match[1]} starts bleeding.`,
      ja: match[1] + 'は出血し始めた。',
      zh: match[1] + '开始流血。',
    })[language],
  },
  {
    pattern: /^(.+) está aturdido y no puede actuar\.$/,
    render: (match, language) => ({
      en: `${match[1]} is stunned and cannot act.`,
      ja: match[1] + 'は気絶していて行動できない。',
      zh: match[1] + '被击晕，无法行动。',
    })[language],
  },
  {
    pattern: /^(.+) está dormido y no puede actuar\.$/,
    render: (match, language) => ({
      en: `${match[1]} is asleep and cannot act.`,
      ja: match[1] + 'は眠っていて行動できない。',
      zh: match[1] + '正在沉睡，无法行动。',
    })[language],
  },
  {
    pattern: /^(.+) se lanza contra (.+)\.$/,
    render: (match, language) => ({
      en: `${match[1]} charges at ${match[2]}.`,
      ja: match[1] + 'が' + match[2] + 'に襲いかかる。',
      zh: match[1] + '向' + match[2] + '猛扑过去。',
    })[language],
  },
  {
    pattern: /^((?:¡Golpe crítico! )?)(.+) recibió (\d+) de daño \((.+) x([\d.]+) · (.+)\)\.(.*)$/,
    render: (match, language) => ({
      en: `${match[1] ? 'Critical hit! ' : ''}${match[2]} took ${match[3]} damage (${match[4]} x${match[5]} · ${match[6]}).${match[7] ? ' The boss reflects ' + match[7].match(/\d+/)?.[0] + ' damage.' : ''}`,
      ja: `${match[1] ? 'クリティカル！' : ''}${match[2]}に${match[3]}ダメージ（${match[4]} x${match[5]} · ${match[6]}）。${match[7] ? 'ボスが' + match[7].match(/\d+/)?.[0] + 'ダメージを反射した。' : ''}`,
      zh: `${match[1] ? '暴击！' : ''}${match[2]}受到${match[3]}点伤害（${match[4]} x${match[5]} · ${match[6]}）。${match[7] ? '首领反弹了' + match[7].match(/\d+/)?.[0] + '点伤害。' : ''}`,
    })[language],
  },
  {
    pattern: /^(.+) te cubre y causa (\d+) de daño\.(.*)$/,
    render: (match, language) => ({
      en: `${match[1]} covers you and deals ${match[2]} damage.${match[3] ? ' The boss reflects ' + match[3].match(/\d+/)?.[0] + ' damage.' : ''}`,
      ja: match[1] + 'がかばい、' + match[2] + 'ダメージを与えた。' + (match[3] ? 'ボスが' + match[3].match(/\d+/)?.[0] + 'ダメージを反射した。' : ''),
      zh: match[1] + '替你挡下攻击并造成' + match[2] + '点伤害。' + (match[3] ? '首领反弹了' + match[3].match(/\d+/)?.[0] + '点伤害。' : ''),
    })[language],
  },
  {
    pattern: /^Alimentación Vampírica: Varek recupera (\d+) PV y 1 MP\.$/,
    render: (match, language) => ({
      en: `Vampiric Feeding: Varek recovers ${match[1]} HP and 1 MP.`,
      ja: `吸血：ヴァレクはHPを${match[1]}、MPを1回復した。`,
      zh: `吸血：瓦雷克恢复了${match[1]}点生命值和1点法力。`,
    })[language],
  },
  {
    pattern: /^(.+) recupera (\d+) de vida\.$/,
    render: (match, language) => ({
      en: `${match[1]} recovers ${match[2]} health.`,
      ja: match[1] + 'はHPを' + match[2] + '回復した。',
      zh: match[1] + '恢复了' + match[2] + '点生命值。',
    })[language],
  },
  {
    pattern: /^Jeanne recupera (\d+) MP\.$/,
    render: (match, language) => ({
      en: `Jeanne recovers ${match[1]} MP.`,
      ja: `ジャンヌはMPを${match[1]}回復した。`,
      zh: `Jeanne恢复了${match[1]}点法力。`,
    })[language],
  },
  {
    pattern: /^El frenesí restaura (\d+) MP\.$/,
    render: (match, language) => ({
      en: `The frenzy restores ${match[1]} MP.`,
      ja: `狂乱がMPを${match[1]}回復した。`,
      zh: `狂乱恢复了${match[1]}点法力。`,
    })[language],
  },
  {
    pattern: /^(.+) resiste el sueño\.$/,
    render: (match, language) => ({
      en: `${match[1]} resists sleep.`,
      ja: match[1] + 'は眠りに抵抗した。',
      zh: match[1] + '抵抗了睡眠效果。',
    })[language],
  },
  {
    pattern: /^¡El Jefe roba la forma de (.+) y la vuelve contra Vanitas!$/,
    render: (match, language) => ({
      en: `The Boss steals ${match[1]}'s form and turns it against Vanitas!`,
      ja: `ボスは${match[1]}の姿を奪い、ヴァニタスに立ち向かわせた！`,
      zh: `首领夺走了${match[1]}的形态，并让它反过来攻击瓦尼塔斯！`,
    })[language],
  },
  {
    pattern: /^¡Vanitas adopta la forma de (.+)!$/,
    render: (match, language) => ({
      en: `Vanitas takes the form of ${match[1]}!`,
      ja: `ヴァニタスは${match[1]}の姿に変身した！`,
      zh: `瓦尼塔斯变成了${match[1]}的形态！`,
    })[language],
  },
  {
    pattern: /^¡La paradoja invierte el crítico! (.+) recupera (\d+) PV\.$/,
    render: (match, language) => ({
      en: `The paradox reverses the critical hit! ${match[1]} recovers ${match[2]} HP.`,
      ja: `パラドックスがクリティカルを反転させた！${match[1]}はHPを${match[2]}回復した。`,
      zh: `悖论反转了这次暴击！${match[1]}恢复了${match[2]}点生命值。`,
    })[language],
  },
  {
    pattern: /^El Libro deja veneno en la herida de (.+)\.$/,
    render: (match, language) => ({
      en: `The Book leaves poison in ${match[1]}'s wound.`,
      ja: `本は${match[1]}の傷口に毒を残した。`,
      zh: `魔导书在${match[1]}的伤口中留下了毒素。`,
    })[language],
  },
  {
    pattern: /^(.+) envenena a (.+)\.$/,
    render: (match, language) => ({
      en: `${match[1]} poisons ${match[2]}.`,
      ja: match[1] + 'は' + match[2] + 'に毒を与えた。',
      zh: match[1] + '使' + match[2] + '中毒。',
    })[language],
  },
  {
    pattern: /^(.+) vuelve a su forma normal\.$/,
    render: (match, language) => ({
      en: `${match[1]} returns to its normal form.`,
      ja: match[1] + 'は元の姿に戻った。',
      zh: match[1] + '恢复了原本的形态。',
    })[language],
  },
  {
    pattern: /^¡El humo tapa la silueta de Vanitas!$/,
    render: (_match, language) => ({
      en: 'Smoke conceals Vanitas’s silhouette.',
      ja: '煙がヴァニタスの姿を覆い隠す。',
      zh: '烟雾遮住了瓦尼塔斯的身影。',
    })[language],
  },
  {
    pattern: /^¡(.+) sigue en pie!$/,
    render: (match, language) => ({
      en: `${match[1]} is still standing!`,
      ja: match[1] + 'はまだ倒れていない！',
      zh: match[1] + '仍然站着！',
    })[language],
  },
  {
    pattern: /^(.+) dejó (.+): (.+)$/,
    render: (match, language) => ({
      en: `${match[1]} dropped ${match[2]}: ${match[3]}`,
      ja: match[1] + 'は' + match[2] + 'を落とした：' + match[3],
      zh: match[1] + '掉落了' + match[2] + '：' + match[3],
    })[language],
  },
  {
    pattern: /^Descansas junto al fuego y recuperas toda la vida y el maná\.$/,
    render: (_match, language) => ({
      en: 'You rest by the fire and recover all health and mana.',
      ja: '焚き火のそばで休み、HPとマナをすべて回復した。',
      zh: '你在篝火旁休息，恢复了全部生命值和法力。',
    })[language],
  },
  {
    pattern: /^Te preparas para seguir avanzando\.$/,
    render: (_match, language) => ({
      en: 'You prepare to keep moving.',
      ja: '先へ進む準備を整えた。',
      zh: '你做好准备，继续前进。',
    })[language],
  },
  {
    pattern: /^Desciendes más profundo\.\.\.\n(.+)$/,
    render: (match, language) => ({
      en: `You descend deeper...\n${match[1]}`,
      ja: `さらに深くへ降りていく……\n${match[1]}`,
      zh: `你继续深入……\n${match[1]}`,
    })[language],
  },
  {
    pattern: /^¡Tus técnicas mejoran!\n([\s\S]+)$/,
    render: (match, language) => ({
      en: `Your techniques improve!\n${match[1]}`,
      ja: `技が強化された！\n${match[1]}`,
      zh: `你的招式强化了！\n${match[1]}`,
    })[language],
  },
  {
    pattern: /^¡(.+) ha caído\.\.\.$/,
    render: (match, language) => ({
      en: `${match[1]} has fallen...`,
      ja: match[1] + 'は倒れた……',
      zh: match[1] + '倒下了……',
    })[language],
  },
  {
    pattern: /^¡Ronda (\d+)! Un jefe bloquea el paso: (.+)\.$/,
    render: (match, language) => ({
      en: `Round ${match[1]}! A boss blocks the way: ${match[2]}.`,
      ja: `第${match[1]}ラウンド！ボスの${match[2]}が道を塞いでいる。`,
      zh: `第${match[1]}回合！首领${match[2]}挡住了去路。`,
    })[language],
  },
  {
    pattern: /^¡Ronda (\d+)! Aparece (.+)\.$/,
    render: (match, language) => ({
      en: `Round ${match[1]}! ${match[2]} appears.`,
      ja: `第${match[1]}ラウンド！${match[2]}が現れた。`,
      zh: `第${match[1]}回合！${match[2]}出现了。`,
    })[language],
  },
  {
    pattern: /^Llegaste a la ronda (\d+)\. Mejor: (\d+)\.$/,
    render: (match, language) => ({
      en: `You reached round ${match[1]}. Best: ${match[2]}.`,
      ja: `第${match[1]}ラウンドに到達。最高記録：${match[2]}。`,
      zh: `你到达了第${match[1]}回合。最佳纪录：${match[2]}。`,
    })[language],
  },
  {
    pattern: /^(.+) no recibe daño gracias al Bastión del Señor\.$/,
    render: (match, language) => ({
      en: `${match[1]} takes no damage thanks to the Lord's Bastion.`,
      ja: match[1] + 'は主の砦に守られ、ダメージを受けない。',
      zh: match[1] + '受到领主壁垒的保护，没有受到伤害。',
    })[language],
  },
  {
    pattern: /^((?:La barrera mágica absorbe \d+ de daño(?: y se rompe)?\. )?)((?:La barrera absorbe \d+ de daño(?: y se rompe)?\. )?)(.+) recibe (\d+) de daño\.$/,
    render: (match, language) => {
      const barriers = [[match[1], true], [match[2], false]].filter(([text]) => text).map(([text, isMagic]) => {
        const amount = text.match(/\d+/)?.[0] || '0';
        const broken = text.includes('se rompe');
        if (language === 'en') {
          return `${isMagic ? 'Magic barrier' : 'Barrier'} absorbs ${amount} damage${broken ? ' and breaks' : ''}.`;
        }
        if (language === 'ja') {
          return `${isMagic ? '魔法バリア' : 'バリア'}が${amount}ダメージを吸収${broken ? 'して破壊された' : 'した'}。`;
        }
        return `${isMagic ? '魔法屏障' : '屏障'}吸收了${amount}点伤害${broken ? '并破裂' : ''}。`;
      });
      const hit = language === 'en'
        ? `${match[3]} takes ${match[4]} damage.`
        : language === 'ja'
          ? match[3] + 'は' + match[4] + 'ダメージを受けた。'
          : match[3] + '受到' + match[4] + '点伤害。';
      return [...barriers, hit].join(language === 'en' ? ' ' : '');
    },
  },
  {
    pattern: /^(.+) recibe (\d+) de daño y cae\. La reescritura termina\.$/,
    render: (match, language) => ({
      en: `${match[1]} takes ${match[2]} damage and falls. The rewrite ends.`,
      ja: match[1] + 'は' + match[2] + 'ダメージを受けて倒れた。書き換えは終了した。',
      zh: match[1] + '受到' + match[2] + '点伤害并倒下。改写效果结束。',
    })[language],
  },
  {
    pattern: /^(.+) recibe (\d+) de daño\.$/,
    render: (match, language) => ({
      en: `${match[1]} takes ${match[2]} damage.`,
      ja: match[1] + 'は' + match[2] + 'ダメージを受けた。',
      zh: match[1] + '受到' + match[2] + '点伤害。',
    })[language],
  },
  {
    pattern: /^¡El frasco era un Mimic! Te muerde por (\d+) PV\.$/,
    render: (match, language) => ({
      en: `The potion was a Mimic! It bites you for ${match[1]} HP.`,
      ja: `ポーションはミミックだった！${match[1]}ダメージを受けた。`,
      zh: `药瓶是拟态怪！它咬了你，造成${match[1]}点伤害。`,
    })[language],
  },
  {
    pattern: /^Recuperas (\d+) puntos de vida\.$/,
    render: (match, language) => ({
      en: `You recover ${match[1]} health.`,
      ja: `HPを${match[1]}回復した。`,
      zh: `你恢复了${match[1]}点生命值。`,
    })[language],
  },
  {
    pattern: /^Recuperas (\d+) puntos de maná\.$/,
    render: (match, language) => ({
      en: `You recover ${match[1]} mana.`,
      ja: `マナを${match[1]}回復した。`,
      zh: `你恢复了${match[1]}点法力。`,
    })[language],
  },
  {
    pattern: /^El humo oculta tus movimientos durante el próximo turno\.$/,
    render: (_match, language) => ({
      en: 'Smoke hides your movements for the next turn.',
      ja: '煙が次のターンまであなたの動きを隠す。',
      zh: '烟雾会在下一回合隐藏你的行动。',
    })[language],
  },
  {
    pattern: /^(.+) queda atrapado y empieza a sangrar\.$/,
    render: (match, language) => ({
      en: `${match[1]} is trapped and starts bleeding.`,
      ja: match[1] + 'は罠にかかり、出血し始めた。',
      zh: match[1] + '被困住并开始流血。',
    })[language],
  },
  {
    pattern: /^Tu ataque aumenta en 3\.$/,
    render: (_match, language) => ({
      en: 'Your attack increases by 3.',
      ja: '攻撃力が3上がった。',
      zh: '你的攻击力提高了3点。',
    })[language],
  },
  {
    pattern: /^El Libro de Vanitas inflige un 10% más de daño\.$/,
    render: (_match, language) => ({
      en: "Vanitas's Book deals 10% more damage.",
      ja: 'ヴァニタスの本のダメージが10%増加した。',
      zh: '瓦尼塔斯的魔导书伤害提高了10%。',
    })[language],
  },
  {
    pattern: /^Varek aumenta un 3% su probabilidad de crítico\.$/,
    render: (_match, language) => ({
      en: "Varek's critical chance increases by 3%.",
      ja: 'ヴァレクのクリティカル率が3%上昇した。',
      zh: '瓦雷克的暴击率提高了3%。',
    })[language],
  },
  {
    pattern: /^(.+) aprovecha la apertura y ataca a (.+)\.$/,
    render: (match, language) => ({
      en: `${match[1]} takes the opening and attacks ${match[2]}.`,
      ja: match[1] + 'は隙を突き、' + match[2] + 'を攻撃した。',
      zh: match[1] + '抓住破绽，攻击了' + match[2] + '。',
    })[language],
  },
  {
    pattern: /^Jeanne alza una barrera mágica de (\d+) PV\.$/,
    render: (match, language) => ({
      en: `Jeanne raises a magic barrier of ${match[1]} HP.`,
      ja: `ジャンヌは${match[1]}HPの魔法バリアを張った。`,
      zh: `Jeanne升起了一道拥有${match[1]}点生命值的魔法屏障。`,
    })[language],
  },
];

let settings = { ...DEFAULT_SETTINGS, keys: { ...DEFAULT_SETTINGS.keys } };
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (saved && typeof saved === 'object') {
    if (Object.hasOwn(LANGUAGE_TAGS, saved.language)) settings.language = saved.language;
    if (Object.hasOwn(SPEEDS, saved.speed)) settings.speed = saved.speed;
    if (saved.keys && typeof saved.keys === 'object') {
      for (const [action, code] of Object.entries(DEFAULT_SETTINGS.keys)) {
        if (typeof saved.keys[action] === 'string' && saved.keys[action].length <= 32) {
          settings.keys[action] = saved.keys[action];
        } else {
          settings.keys[action] = code;
        }
      }
    }
  }
} catch (error) {
  console.warn('No se pudieron cargar las preferencias de diálogo.', error);
}
document.documentElement.lang = LANGUAGE_TAGS[settings.language];

function persistSettings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  document.documentElement.lang = LANGUAGE_TAGS[settings.language];
  document.dispatchEvent(new CustomEvent('rogueknight-settings-change', {
    detail: getDialogueSettings(),
  }));
}

export function getDialogueSettings() {
  return {
    language: settings.language,
    speed: settings.speed,
    speedProfile: SPEEDS[settings.speed],
    keys: { ...settings.keys },
  };
}

export function setDialogueSetting(name, value) {
  if (name === 'language' && Object.hasOwn(LANGUAGE_TAGS, value)) settings.language = value;
  else if (name === 'speed' && Object.hasOwn(SPEEDS, value)) settings.speed = value;
  else throw new Error('La preferencia seleccionada no es válida.');
  persistSettings();
}

const RESERVED_KEYS = new Set([
  'AltLeft', 'AltRight', 'ControlLeft', 'ControlRight', 'MetaLeft', 'MetaRight',
  'ShiftLeft', 'ShiftRight', 'Tab', 'Escape', 'Backspace', 'Delete',
]);

export function setKeyBinding(action, code) {
  if (!Object.hasOwn(settings.keys, action) || typeof code !== 'string'
    || !code || code.length > 32 || RESERVED_KEYS.has(code)) {
    throw new Error('Esa tecla no se puede asignar.');
  }
  const conflict = Object.entries(settings.keys).find(([otherAction, otherCode]) =>
    otherAction !== action && otherCode === code);
  if (conflict) throw new Error(`Esa tecla ya está asignada a ${conflict[0]}.`);
  settings.keys[action] = code;
  persistSettings();
}

export function translateDialogue(message) {
  const language = settings.language;
  if (language === 'es') return message;
  const exact = EXACT_TRANSLATIONS[message];
  if (exact?.[language]) return exact[language];
  for (const entry of TEMPLATE_TRANSLATIONS) {
    const match = message.match(entry.pattern);
    if (match) return entry.render(match, language) || message;
  }
  return message;
}
