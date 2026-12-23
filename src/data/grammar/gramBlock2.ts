// Questions taken out by hand (1.0.110), after gramBlock.ts (that one is generated, don't add to it). The key is
// gramTaskKey() of the question (core/gram/block.ts); every row says what is wrong with it.
export const GRAM_BLOCK2: ReadonlyMap<string, string> = new Map([
  // nicht / kein: the sentence turned into its opposite says something nobody would say, or both answers are right.
  ['0325bc29', 'Jede Wahl beinhaltet keinen Verzicht. 反过来的话不通'],
  ['abf96975', 'Alle Vögel haben keinen Schnabel. 反过来的话不通'],
  ['f9cf5285', 'Tom hat keinen Bachelor. 也对'],
  ['948229a3', 'Wir brauchen zuerst keinen Verleger. 不通'],
  ['bffdba47', 'Rufen Sie keinen Sicherheitsdienst! 也对'],
  ['c681aefd', 'Bewegung in Maßen stimuliert den Kreislauf nicht. 反过来的话不通'],
  ['b77b3c5d', 'Während des Gottesdienstes erhellen Kerzen den Altar nicht. 反过来的话不通'],
  ['691e817d', 'Die Bürger Deutschlands wählen den Bundestag nicht. 反过来的话不通'],
  ['be5777e9', 'Das Waschbecken ist verstopft, ich rufe den Klempner nicht. 前后矛盾；keinen Klempner 也对'],
  ['f52b53b3', 'Ich mache jeden Morgen keinen Spaziergang. 不通'],
  ['eed2243d', 'Ich gönnte mir eine Tasse Kaffee und keinen Donut. 不通'],
  ['67363b47', 'Ich hörte einen Schrei und dann keinen Aufprall. 不通'],
  ['ec793ded', 'Gib mir bitte den Zucker nicht. 不通；keinen Zucker 才对'],
  ['4ee28b05', 'Der Kurs dauert nicht einen Monat. 也对（einen Monat 是时长）'],
  ['b2952e5d', 'Ich habe eine Katze und keinen Papagei. 不通'],
  ['586ad29d', 'Ich mache keinen Führerschein. 也对'],
  // sein / haben … zu: these sentences are no «can be done».
  ['87f53152', 'Es ist nicht nötig … 不是 sein + zu 的被动'],
  ['2d6785d1', 'Ihr einziges Vergnügen ist Musik zu hören. 不是 sein + zu 的被动'],
  ['29826dd3', 'Wir können vorerst nicht mehr / noch nicht sagen. 两个都通'],
  ['981407e3', 'Warum gibt es in Deutschland nicht mehr … Restaurants? 是「更多」，不是「不再」'],
  ['ac44716c', 'Der Lautsprecher würde bald … 中文是普通的将来'],
  // Two-way prepositions whose case the verb decides (anschlagen, aufhängen, vorfahren), or that take both.
  ['e10902fe', 'sich an einem Felsen / einen Felsen anschlagen 两个都对'],
  ['8c769905', 'den Mantel hinter der Tür aufhängen：放东西却用第三格'],
  ['496c5d68', 'vor dem Haus vorfahren：移动却用第三格'],
  ['d0b6f309', 'Tropfen in einem / ein Glas Wasser nehmen 两个都通'],
  ['7d45bcd4', 'auf dem / das Fenster klettern 两个都对，中文分不出'],
  ['19b0b351', 'an der Spitze kommen：移动却用第三格'],
  // One of a kind.
  ['ae450446', 'Ich überlasse die Entscheidung dir. 强调「你」时也对'],
  ['9b260eb4', 'Was Markku am besten kann, ist delegieren. 不是情态动词排句'],
  ['f0986001', 'Dann macht es gründlich sauber! 的 es 是宾语'],
]);
