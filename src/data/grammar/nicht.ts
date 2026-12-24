// nicht 放哪里 (1.0.115, 游戏设计「母语老师检查后补的题」): a statement and its negation. Asked as a choice (the wrong ones are
// what Chinese learners write: nicht in front of the verb, nicht always at the end, nicht instead of kein) and, a little
// later, as writing (「把这句话改成否定」). `also`: other negations of the same statement that are just as right.

export interface NegItem {
  /** Words of the word list this hangs on. */
  keys: string[];
  yes: string;
  no: string;
  /** The Chinese of the negation. */
  zh: string;
  wrong: string[];
  also?: string[];
}

const n = (keys: string[], yes: string, no: string, zh: string, wrong: string[], also?: string[]): NegItem => ({ keys, yes, no, zh, wrong, also });

export const NICHT_ITEMS: NegItem[] = [
  // in front of gern, oft, immer, sehr, viel
  n(['tanzen'], 'Ich tanze gern.', 'Ich tanze nicht gern.', '我不喜欢跳舞。', ['Ich tanze gern nicht.', 'Ich nicht tanze gern.']),
  n(['kochen'], 'Er kocht gern.', 'Er kocht nicht gern.', '他不喜欢做饭。', ['Er kocht gern nicht.', 'Er nicht kocht gern.']),
  n(['aufstehen', 'früh'], 'Ich stehe gern früh auf.', 'Ich stehe nicht gern früh auf.', '我不喜欢早起。', ['Ich stehe gern früh auf nicht.', 'Ich nicht stehe gern früh auf.']),
  n(['Kino', 'oft'], 'Wir gehen oft ins Kino.', 'Wir gehen nicht oft ins Kino.', '我们不常去看电影。', ['Wir nicht gehen oft ins Kino.', 'Wir gehen oft ins Kino nicht.']),
  n(['pünktlich', 'immer'], 'Der Zug ist immer pünktlich.', 'Der Zug ist nicht immer pünktlich.', '火车不是每次都准点。', ['Der Zug ist immer pünktlich nicht.', 'Der Zug nicht ist immer pünktlich.']),
  n(['schlafen'], 'Ich schlafe sehr gut.', 'Ich schlafe nicht sehr gut.', '我睡得不太好。', ['Ich schlafe sehr gut nicht.', 'Ich nicht schlafe sehr gut.']),
  n(['arbeiten', 'viel'], 'Er arbeitet viel.', 'Er arbeitet nicht viel.', '他工作不多。', ['Er arbeitet viel nicht.', 'Er nicht arbeitet viel.']),
  // in front of places and directions
  n(['wohnen'], 'Ich wohne in Berlin.', 'Ich wohne nicht in Berlin.', '我不住在柏林。', ['Ich wohne in Berlin nicht.', 'Ich nicht wohne in Berlin.']),
  n(['kommen'], 'Er kommt aus Spanien.', 'Er kommt nicht aus Spanien.', '他不是从西班牙来的。', ['Er kommt aus Spanien nicht.', 'Er nicht kommt aus Spanien.']),
  n(['Schule', 'Kind'], 'Das Kind geht heute in die Schule.', 'Das Kind geht heute nicht in die Schule.', '孩子今天不去上学。', ['Das Kind geht heute in die Schule nicht.', 'Das Kind heute nicht geht in die Schule.']),
  n(['fahren'], 'Wir fahren heute nach Hause.', 'Wir fahren heute nicht nach Hause.', '我们今天不回家。', ['Wir fahren heute nach Hause nicht.', 'Wir heute nicht fahren nach Hause.']),
  n(['Arbeit'], 'Ich gehe morgen zur Arbeit.', 'Ich gehe morgen nicht zur Arbeit.', '我明天不去上班。', ['Ich gehe morgen zur Arbeit nicht.', 'Ich morgen nicht gehe zur Arbeit.']),
  n(['Schlüssel', 'Tisch'], 'Der Schlüssel liegt auf dem Tisch.', 'Der Schlüssel liegt nicht auf dem Tisch.', '钥匙不在桌子上。', ['Der Schlüssel liegt auf dem Tisch nicht.', 'Der Schlüssel nicht liegt auf dem Tisch.']),
  n(['Schwester'], 'Meine Schwester ist zu Hause.', 'Meine Schwester ist nicht zu Hause.', '我姐姐不在家。', ['Meine Schwester ist zu Hause nicht.', 'Meine Schwester nicht ist zu Hause.']),
  n(['Büro', 'Chef'], 'Der Chef ist im Büro.', 'Der Chef ist nicht im Büro.', '老板不在办公室。', ['Der Chef ist im Büro nicht.', 'Der Chef nicht ist im Büro.']),
  n(['Bruder'], 'Mein Bruder wohnt hier.', 'Mein Bruder wohnt nicht hier.', '我哥哥不住这儿。', ['Mein Bruder nicht wohnt hier.', 'Mein Bruder hier nicht wohnt.'], ['Mein Bruder wohnt hier nicht.']),
  // in front of a prepositional object
  n(['warten', 'Bus'], 'Ich warte auf den Bus.', 'Ich warte nicht auf den Bus.', '我不是在等公交车。', ['Ich warte auf den nicht Bus.', 'Ich nicht warte auf den Bus.']),
  n(['interessieren', 'Fußball'], 'Ich interessiere mich für Fußball.', 'Ich interessiere mich nicht für Fußball.', '我对足球不感兴趣。', ['Ich nicht interessiere mich für Fußball.', 'Ich interessiere nicht mich für Fußball.']),
  n(['sprechen', 'Geld'], 'Wir sprechen über Geld.', 'Wir sprechen nicht über Geld.', '我们不谈钱。', ['Wir sprechen über nicht Geld.', 'Wir nicht sprechen über Geld.']),
  n(['denken', 'Prüfung'], 'Ich denke an die Prüfung.', 'Ich denke nicht an die Prüfung.', '我不去想考试的事。', ['Ich denke an nicht die Prüfung.', 'Ich nicht denke an die Prüfung.']),
  // in front of adjectives
  n(['teuer', 'Hotel'], 'Das Hotel ist teuer.', 'Das Hotel ist nicht teuer.', '这家酒店不贵。', ['Das Hotel ist teuer nicht.', 'Das Hotel nicht ist teuer.']),
  n(['müde'], 'Ich bin müde.', 'Ich bin nicht müde.', '我不累。', ['Ich bin müde nicht.', 'Ich nicht bin müde.']),
  n(['scharf', 'Suppe'], 'Die Suppe ist scharf.', 'Die Suppe ist nicht scharf.', '这汤不辣。', ['Die Suppe ist scharf nicht.', 'Die Suppe nicht ist scharf.']),
  n(['Kaffee', 'schmecken'], 'Der Kaffee schmeckt gut.', 'Der Kaffee schmeckt nicht gut.', '这咖啡不好喝。', ['Der Kaffee schmeckt gut nicht.', 'Der Kaffee nicht schmeckt gut.']),
  n(['fertig'], 'Wir sind fertig.', 'Wir sind nicht fertig.', '我们没弄完。', ['Wir sind fertig nicht.', 'Wir nicht sind fertig.']),
  n(['schwer', 'Aufgabe'], 'Die Aufgabe ist schwer.', 'Die Aufgabe ist nicht schwer.', '这道题不难。', ['Die Aufgabe ist schwer nicht.', 'Die Aufgabe nicht ist schwer.']),
  // in front of the verb at the end
  n(['schwimmen'], 'Ich kann schwimmen.', 'Ich kann nicht schwimmen.', '我不会游泳。', ['Ich kann schwimmen nicht.', 'Ich nicht kann schwimmen.']),
  n(['rauchen'], 'Hier darf man rauchen.', 'Hier darf man nicht rauchen.', '这里不能抽烟。', ['Hier darf man rauchen nicht.', 'Hier man darf nicht rauchen.']),
  n(['verstehen'], 'Ich habe dich verstanden.', 'Ich habe dich nicht verstanden.', '我没听懂你的话。', ['Ich habe dich verstanden nicht.', 'Ich nicht habe dich verstanden.']),
  n(['anrufen'], 'Er ruft mich an.', 'Er ruft mich nicht an.', '他不给我打电话。', ['Er ruft mich an nicht.', 'Er nicht ruft mich an.']),
  n(['mitkommen'], 'Meine Freundin kommt heute mit.', 'Meine Freundin kommt heute nicht mit.', '我女朋友今天不一起来。', ['Meine Freundin kommt heute mit nicht.', 'Meine Freundin heute nicht kommt mit.']),
  n(['Fenster', 'aufmachen'], 'Ich mache das Fenster auf.', 'Ich mache das Fenster nicht auf.', '我不开窗户。', ['Ich mache das Fenster auf nicht.', 'Ich nicht mache das Fenster auf.']),
  n(['Rechnung', 'bezahlen'], 'Ich habe die Rechnung bezahlt.', 'Ich habe die Rechnung nicht bezahlt.', '我没付账单。', ['Ich habe die Rechnung bezahlt nicht.', 'Ich nicht habe die Rechnung bezahlt.']),
  n(['müssen', 'Wochenende'], 'Am Wochenende muss ich arbeiten.', 'Am Wochenende muss ich nicht arbeiten.', '周末我不用上班。', ['Am Wochenende muss ich arbeiten nicht.', 'Am Wochenende nicht muss ich arbeiten.']),
  // nothing to stop at: last
  n(['kommen', 'heute'], 'Ich komme heute.', 'Ich komme heute nicht.', '我今天不来。', ['Ich heute nicht komme.', 'Ich nicht komme heute.']),
  n(['kennen', 'Mann'], 'Ich kenne den Mann.', 'Ich kenne den Mann nicht.', '我不认识这个男的。', ['Ich nicht kenne den Mann.', 'Ich kenne den nicht Mann.']),
  n(['finden', 'Brille'], 'Ich finde meine Brille.', 'Ich finde meine Brille nicht.', '我找不到我的眼镜。', ['Ich nicht finde meine Brille.', 'Ich finde meine nicht Brille.']),
  n(['wissen'], 'Das weiß ich.', 'Das weiß ich nicht.', '这个我不知道。', ['Das ich weiß nicht.', 'Das nicht weiß ich.']),
  n(['Drucker', 'funktionieren'], 'Der Drucker funktioniert.', 'Der Drucker funktioniert nicht.', '打印机坏了，用不了。', ['Der Drucker nicht funktioniert.', 'Der nicht Drucker funktioniert.']),
  n(['Hilfe', 'brauchen'], 'Ich brauche deine Hilfe.', 'Ich brauche deine Hilfe nicht.', '我不需要你帮忙。', ['Ich nicht brauche deine Hilfe.', 'Ich brauche deine nicht Hilfe.']),
  // ein and nouns without an article: kein, not nicht
  n(['Zeit'], 'Ich habe Zeit.', 'Ich habe keine Zeit.', '我没时间。', ['Ich habe nicht Zeit.', 'Ich habe Zeit nicht.']),
  n(['Hunger'], 'Ich habe Hunger.', 'Ich habe keinen Hunger.', '我不饿。', ['Ich habe nicht Hunger.', 'Ich habe Hunger nicht.']),
  n(['Fleisch', 'essen'], 'Ich esse Fleisch.', 'Ich esse kein Fleisch.', '我不吃肉。', ['Ich esse nicht Fleisch.', 'Ich esse Fleisch nicht.']),
  n(['Auto'], 'Wir haben ein Auto.', 'Wir haben kein Auto.', '我们没有车。', ['Wir haben nicht ein Auto.', 'Wir haben ein Auto nicht.']),
  n(['Tee', 'trinken'], 'Sie trinkt Tee.', 'Sie trinkt keinen Tee.', '她不喝茶。', ['Sie trinkt nicht Tee.', 'Sie trinkt Tee nicht.']),
  n(['Geschwister'], 'Ich habe Geschwister.', 'Ich habe keine Geschwister.', '我没有兄弟姐妹。', ['Ich habe nicht Geschwister.', 'Ich habe Geschwister nicht.']),
  n(['Arzt'], 'Er ist Arzt.', 'Er ist kein Arzt.', '他不是医生。', ['Er nicht ist Arzt.', 'Er ist Arzt nicht.'], ['Er ist nicht Arzt.']),
];
