// The English words that are words, but nothing one can hold, each with what he does and says. What the moves are is in reactions.ts.
import { answers } from "./reactions.ts";
import type { Sort } from "./reactions.ts";

/* ---------- the words: how he reacts, and what is said ---------- */
const WORDS: Record<Sort, string> = {
  does: `
ACT bow He acts. Nobody claps.
ADD think One and one. Two, he thinks.
AMUSE laugh He amuses himself. Somebody has to.
APED laugh He aped somebody. Nobody noticed.
ASK reach “Excuse me…” Nobody answers.
ATE sad He ate. That was yesterday.
BAKE hot He'd bake a cake. He has no oven.
BAKES hot He bakes. In his mind it smells lovely.
BASK hot He basks. All he needs now is a beach.
BEAT hop He has found the beat. Nobody else has.
BEATS hop Good beats. Bad dancer.
BEG beg Please? Pretty please? No.
BET think He bets on himself. The odds are bad.
BID up Going once, going twice… to nobody.
BIDE wait He bides his time. That's enough.
CARE love He cares. More than he shows.
CATER bow Dinner for sixty? With what?
CHAR hot Only a little burnt at the edges.
CREATE cheer He creates something. It is invisible.
CREPT sneak He crept. Past nobody at all.
DARE cheer He dares! What, he doesn't say.
DEAL reach Deal! He shakes hands with the air.
DIAL knock He dials. Nobody picks up.
DIE faint He dies, like in the theatre. And gets up again.
EARN think Honest work? He'll think about it.
ENTRAP sneak To catch somebody in a trap. How rude.
GET reach Get what? He tries anyway.
GIRD grab He tightens a belt he doesn't have.
GRIP grab A firm grip on nothing.
GRIPS grab He grips the air. The air slips away.
HARK listen Hark! … No. Nothing.
HARM shake He wouldn't harm a fly.
HARMS shake It harms nobody, he says.
HAS shrug He has. Hardly anything, but he has.
HATE angry Hate is a big word. He puts it back.
HEAR listen What was that? Oh. His stomach.
INKS reach He signs his name in the air.
KISS love Mwah. For whoever wants it.
LADE grab To load a ship. That sounds like work.
LAIN sleep He has lain down for a second.
LANDS hop He hops. He lands. Perfect.
LAP spin One lap around himself.
LEAN lean He leans on nothing. It nearly holds.
LEANT lean He leant on the air. Once.
LEAPT hop He leapt. You nearly missed it.
LED run He led. Nobody followed.
LET beg Let him go? That would be nice.
LIE think He never lies. That was one.
LOP reach He lops off… no. Better not.
MAR shake To spoil something. He would never.
MARK down On your marks…
MARKS cheer Full marks for spelling.
MASH angry He mashes potatoes that aren't there.
MET bow They met. It was nice.
NAG angry “Sit up straight!” He nags quite well.
NIP ouch Nip! Something pinched him.
PACE run He paces. The floor is getting tired.
PAINTS reach He paints a wall. Only in his head.
PANT ill He pants. He should do more sport.
PARE reach He cuts it thin. Thin slices of nothing.
PART bow Time to part? He was just getting comfortable.
PAT nod A pat on the back. From himself.
PING hop Ping!
PINGS hop Ping, ping. Two of them.
PLEA beg “I plead: hungry.”
POLL cheer Hands up! One vote. It wins.
PRINT down One footprint. It's his.
RACE run He races. He is first. And last.
RAN run He ran. Here he is again.
RAP hop Yo. Yo, yo. That was it.
RATE think Two stars. The beds are hard.
REACT bang Look! A reaction.
REAP sad You reap what you sow. He sowed nothing.
REHEAT hot Warm it up again? There is nothing left.
RID shake He wants to be rid of it. Of what?
RIP still Rrrip. That was his trousers. Say nothing.
SAID nod That's what he said.
SAT sit He sat. Then he didn't.
SENT reach Sent! It never arrived.
SET down Ready, set… and?
SKATES lean He glides. Without any ice.
SLID lean He slid. With style.
SOB cry A short sob. Better now.
SPED run He sped off. In his head.
STAB shake No stabbing. That's a rule.
TAG reach Tag! You're it.
TAKE grab He takes. His hand stays empty.
TAKES think It takes courage. And quite a while.
TAP knock Tap, tap, tap. Nobody's home.
TEE lean Golf! He swings. The ball is missing.
TRACE down He looks closely. Not a trace of anything.
TRIP trip Whoops! Who put the floor there?
WILL cheer Where there's a will… and he has one.
BLAME shake It wasn't him. It was the hat.
BLARE bang TARAAA! And silence again.
BLEAT sing Baaa. A sheep would believe him.
CITE think He quotes somebody. He forgot who.
CLEAN nod He wipes the dust off his knees.
CUT still Cut! … Was that good?
DAB reach Dab, dab. The spot stays.
ENLIST cheer Join up? They'd make him stand in rows.
HEAL nod Time heals everything. Slowly.
HOST bow He plays the host. The guests are late.
KNELT down He knelt. His knees didn't like it.
LASH angry He lashes out. The air ducks.
LEAK cry Something leaks. Drip.
LEND shake Lend it? He'd never see it again.
LENT sad He lent it to somebody. Gone for ever.
LOSE cry He loses. To whom? Himself.
MOAN sad Ohhh. That helped a little.
MOW lean He mows. Something's missing: the grass.
OPT think He has to choose. He chooses neither.
OWN grab Mine! What is?
PANIC run PANIC! … Good. That's done.
POINT reach He points. There's nothing to see.
PREP nod Well prepared is half the job.
PRISE grab He prises it open. There's no it.
RAMBLE run He rambles on. And on. And on.
RANT angry And ANOTHER thing!
RISE up Rise and shine! He does one of them.
RUIN sad One word, and everything's ruined.
RUN run Run! Where to? Just run!
SHONE cheer He shone. Only for a moment.
SHOT faint He's hit! No. It was only a word.
SHOVE grab He shoves. The air gives in.
SLIP trip Whoops! He slips on nothing at all.
SOLVE think Solved! What was the question?
SWAM lean He swam, on dry land. Without style.
TALK listen He talks to himself. Good company.
TURN spin He turns. And turns back.
WASH reach Behind the ears as well.
WON cheer He won! Against nobody.
STEP run One step. And another one. He's good at this.
STEPS run Left, right, left. Where to?
REST sit A short rest. He has earned it. Nearly.
RESET spin Back to the beginning. He turns round once.
RESENT angry He resents that. Whatever it was.
REPENT beg He's sorry. For a few things, really.
ENTER knock He'd like to enter. Anything with a door.
STEER run He steers left. Nothing turns.
SEE still He sees. Mostly himself, from above.
SEEN still Seen? By whom? He stands very still.
SPENT shrug All spent. It wasn't much.
COVER down Take cover! From what?
ROVE run He roves about. In a very small circle.
MIND think He makes up his mind. Then another one.
LAST late He comes last. In a race of one.
SPIT shake He doesn't do that. Mother would hear of it.
SPLIT grab He splits something in two. It was air.
SPILT sad Spilt. It is always the full ones.
SLAP ouch He slaps a fly. It was his own cheek.
WIN cheer He wins! What, he'll find out later.
WINS cheer He wins again. Nobody else was playing.
MUST late He must. Somebody always must.
LODGE knock A room for one night, please.
GONE look Gone. It was there a moment ago.
DONE nod Done! What was it again?
LONG wait He waits. It gets longer.
OGLE look He makes big eyes. Nobody makes any back.
ROAR bang Raaah! He has frightened himself.
ROT ill Something here is rotting. Not him, he hopes.
FLOW wind Everything flows. He sways a little.
FLEW up It flew. Away, as they do.
OWE beg He owes somebody something. As always.
LOWER down Lower. Lower. That's the floor.`,
  feels: `
ACNE sad A pimple. Today of all days.
AIL ill Something ails him. It has passed.
AMPLE nod That is ample. More than enough.
APT nod Just the right word. How apt.
BENT bow Bent, but not broken.
BEST cheer His best day ever? Not yet.
DEAD faint Dead tired. Only tired.
DEAR sad Oh dear. Oh dear, oh dear.
EASED nod That eased it. Whatever it was.
EPIC cheer Epic! Imagine the music.
FATE dark Fate. It could have knocked.
FEAR cold Brr. What was that behind him?
FREE cheer Free! It feels good just to say it.
FRET sad He frets. It doesn't help.
HARSH sad Harsh. But fair.
ILL ill He feels ill. No, he's fine.
INERT still He doesn't move. Not one bit.
IRATE angry Irate! That's angry in a better suit.
IRE angry Ire. A small word for a big temper.
LAME sad That joke was lame. He agrees.
MEAN angry He tries to look mean. It's sweet.
MEANT nod That's what he meant. Probably.
NEAT nod Neat. He dusts himself off.
NICE love How nice. He means it.
PAIN ouch Ouch. That word hurts.
PALE pale All the colour leaves his face.
RAPT listen He listens, spellbound. To nothing.
RASH ouch That was rash. And now it itches.
REAL ouch Is this real? He pinches himself. Yes.
RIPE shrug Not ripe yet. Give him a week.
SAD cry A sad moment. And over.
SKIN look All skin. Comes in one size.
TAME nod He's quite tame. He doesn't bite.
TIRE sleep Words can tire a man out.
ABLE nod He is able to do anything. Nearly.
BAD ill Not good. Not good at all.
BALD down He counts his hairs. Still three.
BARE cold Rather cold, without a coat.
BLANK still Nothing. His head is empty.
BLEAK dark Dark, cold, and it's Monday.
CURT shake Short answers only. No.
DRAB sad Grey on grey. Only his shirt isn't.
LOST look Lost? He's exactly here.
WAN pale He looks a bit pale today.
WORN sleep Worn out. Five minutes, please.
TENSE still He is tense. Like a string, only thinner.
STERN angry He looks stern. It doesn't suit him.
TEEN angry Like when he was fifteen. Nobody understands him.
TEENS shrug Those were the years. He had more hair.
LIT hot He's all lit up. From the inside.
MAD angry Mad? He? He only looks like it.
SMART think Smart. He taps his head. It sounds hollow.
OLD lean His back. His knees. He's fine.
LONE sad All alone. He waves to himself.
MOOD love He's in a mood. It's a good one.
FEW shrug Few. Fewer than he'd like.
WOE cry Oh woe! He read that somewhere.
WORE nod He wore something like it once. It was brown.`,
  where: `
ACRE look An acre of land. He looks for the end of it.
AFTER late And after that? We'll see.
AIR wind Fresh air. Free of charge.
ALDER up An alder is a tree. He looks for it.
ALP up A mountain. He looks up. And up.
ASH down Ash. Something burned here once.
BASE cheer Home base! Nobody can catch him now.
BRIG shake A prison on a ship. No, thank you.
DALE look Over hill and dale. He sees neither.
DIN bang What a din! Oh. It has stopped.
EAST look East is that way. Or that way.
ELM up An elm is a tree. He looks for it.
EON wait An eon goes by. It felt like a second.
ERA late One era ends. Another begins. Hello.
FAR look How far is it? Too far.
HEAT hot Phew. Who turned up the heat?
HERE down Here. Exactly here.
HOAR cold White frost everywhere. His nose is cold.
LANE look A quiet lane. Nobody is on it.
LARDER look The larder. If only he had one.
LATE late Late! He looks at his wrist. No watch.
LOW down Low. Lower. That's low enough.
MARSH ill A marsh. His feet feel wet already.
NEAR listen Something is near. He can feel it.
NILE look The Nile. Very long, and very far away.
ONCE wait Once upon a time, there was a hat.
PARC bow A park, but in French. Ooh la la.
PEAT down Peat. It smells of old earth.
PIER wind A pier. He can almost hear the gulls.
PIT down A pit? He checks the ground. All good.
RANCH look A ranch. A lot of land and no doors.
REEF still A reef. Careful with the ship.
RIDGE up A ridge. That would be a climb.
SITE sit A good site for a rest.
THERE look There! … No. There?
TIER up One tier higher? He's fine here.
BANK sneak A bank! No. Not that again.
DEN sneak An animal's den. He asks nobody in.
HOT hot Hot! He blows on his fingers.
HOVEL shrug A very small house. It has a door, though.
INLET look A small bay. Good for hiding a boat.
ISLE look A very small island. Room for one.
LAB still A lab. Don't touch anything.
LAKE look A lake would be nice now.
PATIO sit Sun, a chair, a cold drink. In his head.
SPIRE up The tip of a tower. His neck hurts.
TOP cheer On top of the world! It's flat here.
STEEP lean It goes up here. Or down. He leans.
OVER hop Over it he goes! Over what?
COVE look A small bay with warm water. Not here.
DIM dark Somebody has turned down the light.
DOOM dark Doom! It gets a little darker. That was all.
MID down The middle. He's standing right on it.
PAST late The past is behind him. He checks.
DUST ill Dust! Achoo. It was there before him.
DAM still A dam. He stands like one.
MART knock A market. Closed, as it seems.
GLEN look A green valley. In his mind it has sheep.
PORT wind A port. He can smell the sea from here.
CARPORT shrug A roof for a car. He has neither.`,
  little: `
AM wait I am… what?
AMEN beg Amen. That was short.
AN wait An… an… an what?
AND wait And? … And?
ARE wait Are we there yet?
AS wait As… as what?
AT wait At… at last?
BE think To be, or not to be. He is.
HE look He? Which he? Oh. Him.
IN shrug In? He'd rather be out.
INTER wait Inter… inter what?
IS nod Is it? It is.
IT look It. He looks around for it.
ME bow Me? He'd be delighted.
NIL shake Nil. Nothing at all.
NO shake No. No, no, no.
NOR shrug Neither this nor that.
NOT shake Not now. Not here. Not him.
ON dark On. Off. And on again.
OP hop Op. A hop that lost its H.
OR look This or that? He can't decide.
PRE wait Pre… before what?
SO wait So… yes. So.
THE wait The… the what? He waits.
TO wait To… to whom?
UM think Um…
UP up Up! Nice view.
US meet Us. That sounds nice.
WAS shrug It was what it was.
ALL look All? All of it? All.
INTO wait Into… into what?
NOW late Now! Or now. Or… now.
SHE look She? Who is she?
THEN wait And then? And then?
THOSE reach Those? No, those. Over there.
WE meet We! There's more than one of us.
PER wait Per what? Per day? Per person?
ITS shrug Its… whose?
FOR reach For… you? For him?
FORE bang Fore! That's what they shout before it hits.`,
  people: `
CON meet A con man? Not him. It was the wrong hat.
DAD meet Dad? Is that you?
EATER nod A good eater. He would prove it.
GENT bow A true gent lifts his hat. What hat?
HER meet Her? Where?
KEN meet Ken? Are you there, Ken?
KIN love His family. They'd be so proud.
MA beg “Ma! I'll be late for dinner!”
MALE nod Male. It says so in his passport.
NAME shrug His name? Nobody has ever asked.
NAMES look He knows a lot of names. Nobody answers.
PAIR look A pair is two. He counts. One.
PAM meet Pam? … Pam!
PRO bow A real pro. He takes a bow.
REP shake A salesman? He isn't buying anything.
SIR meet “Yes, sir!”
SON meet “My son!” Somebody must feel meant.
UMP still The umpire says: out! If only.
CLAN love All his cousins at once. Very loud.
COP still A policeman? Everybody look normal.
LEO meet Leo? Is that you, Leo?
MASON knock A mason builds walls. He's against walls.
PEER meet Somebody like him. There can't be many.
PEST shake Somebody is a pest. He looks round. Oh.
LOVER love For somebody, somewhere. She has no idea yet.
TSAR bow Your Majesty! Nobody there.
ACTOR bow To be, or not to be. He forgot the rest.
CAPTOR sneak Whoever caught him, he's gone again.
FOE angry A foe! Show yourself! Better not.
DOE still A deer. Don't move. It's gone.`,
  talk: `
AD think An ad. He doesn't believe a word of it.
AID cheer First aid! He only knows the second.
ALE shrug An ale? Not at this hour.
AMP bang An amp. This one goes up to eleven.
ANTE think He raises the ante. What is an ante?
ARC reach An arc. He draws one in the air.
BEE spin A bee! Where? Where?
CARET up A caret. The little roof above the 6.
CENT think One cent. His thoughts cost more.
DIRGE sing A very sad song. He knows all of it.
FARE shrug The fare, please! His pockets are empty.
FEAT bow A great feat. Applause, please.
FEE shrug A fee? For what?
GIN shake Gin? Not before dinner.
GRID think Lines, and more lines across them.
INSET look A small picture inside a big one.
LAT cheer A muscle in his back. He shows it.
LEI bow A chain of flowers. Aloha!
LID nod There's a lid for everything, they say.
MANE nod A mane! He strokes his three hairs.
OPUS think His great opus. Page one is still empty.
PACT reach A pact! He shakes his own hand.
PANE knock A pane of glass. It must be very clean.
PANEL think The panel says: maybe.
PAR nod Par. Average, and proud of it.
PEAL listen Bells! Somewhere far away.
PENAL shake That's about prisons. Next word, please.
PILE reach A pile of nothing. Very tidy.
PINT reach A pint of air. Cheers.
PLEAT look A pleat. His shirt has none.
PORE think A tiny hole in his skin. Not an exit.
POW bang POW! The air had it coming.
RAFT lean A raft? There is no water here.
RENT sad The rent! He had almost forgotten.
RIG shrug A rig. That belongs on a ship.
RITE spin A solemn rite. He turns around, twice.
ROAN think A roan is a horse in two colours.
ROE ill Fish eggs. Now he isn't hungry any more.
SAP ouch Sap. Everything is a bit sticky.
SHAM think A sham? Him? Never.
SIGN up A sign! He waits for a second one.
SIN sneak A small sin. Nobody saw it.
SKIT bow A very short play. The end.
SLAIN faint Slain! Like a knight in a story.
SPRIG reach A tiny twig. Blink, and it's gone.
STAKES think The stakes are high. He isn't tall.
SUM think He does the sum. It comes to one.
TAB shrug Put it on his tab.
TACO grab A taco! It falls apart before he can bite.
TALE sit A tale! It begins with a hat.
TAPER lean It gets thinner and thinner and thin…
TASK think His task for today: home.
TENS look Tens! He runs out of fingers.
ONES look Ones. They stand around alone.
TIP nod A tip: look twice before you take a hat.
TOES down Ten toes. All there.
TONE sing He finds the tone. Nearly.
ANKLE ouch His ankle. He turned it once.
ANKLET look A chain for the foot. Very elegant.
BALE grab A bale of hay. His back says no.
BALM love Balm for the soul. And for the lips.
BAN shake Forbidden! He'd like to know what.
BEAM up A beam of light. Not on him, please.
BLADE still Sharp! He keeps his fingers in.
CAIRN down A small heap of stones. Somebody was here.
COT sleep A very small bed. His feet hang out.
DELL look A small valley. It rhymes with well.
END bow The end? Not yet.
ICON still He holds still like a holy picture.
IOTA down Not one iota. That's very little.
LANCE run Like a knight! Without the horse.
LAW nod The law is the law. Alas.
LINT look Fluff from his pocket. Eight years old.
MARE run Clip, clop. A horse without a rider.
NIT ouch A nit. That itches just to read it.
OAT shrug One oat. Now for the other thousand.
OPTIC look Something about eyes. He blinks.
PEP hop Full of pep! For a second.
PERIL still Danger! Somewhere. Probably.
PILES reach Piles and piles. Of nothing.
RUT run Always the same way. Round and round.
SLIT look A narrow slit. He peeps through it.
SOLE down The sole of his foot. It has a hole.
STILE hop Over the stile! There is none.
TIC shake His eye twitches. It's nothing.
TOPIC think Change the topic, please.
TUNIC bow Like an old Roman. All he needs is a sandal.
UNIT nod One unit. Of him.
ROLE bow He plays a role. The one with few words.
CLOVE ill A clove of garlic. He breathes the other way.
LORE listen Old stories. His grandfather knew them all.
ION think Something very small. He has lost it.
PLAIT spin He'd plait his hair. Both of them.
SILT down Fine mud from a river. Between his toes.
PITA think Warm bread with something in it. He swallows.
SLAT grab A thin piece of wood. He got a splinter.
SPLAT bang Splat! Something fell. Or somebody.
LISP sing He lisps a little song. It's very sweet.
WING up One wing. One can only fly in circles.
SWIG cheer One big swig. Of nothing. Cheers!
RUST shake It squeaks when he moves. That's rust.
STUD look A small button for an ear. Not for his.
MAST still He stands straight as a mast.
TRAM late The tram has just left. Of course.
DART ouch Right in the middle! Of his foot.
RUM spin He only smelled it, he says.
TUM sit His tummy rumbles. He talks to it.
GEL up For the hair. He has three.
NODE nod Where two lines meet. He nods at it.
DOLE reach A little for everybody. He holds out his hand.
CROP look A whole field of something. A good year.
RAPTOR run Run! It has been dead for a while. Still.
TARP down One can hide under it. He tries without.
ROTA late Whose turn is it? Not his. Never his.
FLOE cold A piece of ice in the sea. Brrr.
SPREE run A little spree. Once round the shops and back.`,
};
/** Said when the same word comes again. */
const AGAIN: Record<Sort, string[]> = {
  does: [
    "“Q”, once more, for practice.",
    "“Q”. He's getting better at it.",
    "“Q”, and now with feeling.",
    "“Q”, for everybody who missed it.",
  ],
  feels: [
    "“Q”. The feeling is still there.",
    "Still “Q”. A little less, maybe.",
    "“Q” again. It comes and goes.",
    "“Q”. He makes the face for it.",
  ],
  where: [
    "“Q”. He looks again. Still nothing.",
    "“Q”? It hasn't come any closer.",
    "“Q”. It must be somewhere.",
    "“Q”. He'll send a postcard.",
  ],
  little: [
    "“Q”… and then?",
    "“Q”. The rest of the sentence is missing.",
    "“Q”, “Q”, “Q”. A fine little word.",
    "“Q”. He waits. You wait.",
  ],
  people: [
    "“Q”? Still nobody.",
    "“Q”! Maybe a bit louder.",
    "“Q”? He asks again, politely.",
    "“Q” must be out for lunch.",
  ],
  talk: [
    "“Q”. He nods, as if he knew all about it.",
    "“Q” again. A good word to say.",
    "“Q”. He could talk about it for hours.",
    "“Q”. Nothing to hold, but nice to know.",
  ],
};
answers(WORDS, AGAIN, [
  (w) => `“${w}”? Never heard of it.`,
  (w) => `“${w}”. He looks it up. Nothing.`,
  (w) => `${/^[AEIOU]/.test(w) ? "An" : "A"} “${w}”? What would that be?`,
]);
