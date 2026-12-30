// Why each ant is called what it is, and the kind of work that suits it. A new task goes to a free ant of its kind first.
export const KINDS = { build: 'Building', fix: 'Fixing', check: 'Checking', research: 'Research', design: 'Design', write: 'Writing', data: 'Data', plan: 'Planning' }
export const LORE = `
Atta|build|A leafcutter. It carries leaves home piece by piece and farms a fungus on them, in nests with millions of workers.
Lasius|write|The small black ant of gardens. It looks after herds of aphids and milks them for honeydew, day after day.
Messor|data|A harvester. It gathers seeds, sorts them and stores them in granaries underground.
Formica|build|A wood ant. It piles up mounds of needles and twigs that hold the warmth of the sun.
Myrmica|write|Some blue butterflies pass their caterpillars off as its young, and it raises them to the end.
Eciton|plan|An army ant. The workers link their own bodies into bridges, and the bridge comes apart when it is no longer needed.
Pheido|fix|The big-headed ant. Some workers have huge heads full of jaw muscle, for seeds nobody else can crack.
Oeco|design|The weaver ant. It pulls leaves together and sews them up with silk from its own larvae.
Tepi|write|It moves house easily and often. Crush one and it smells, many say, of rotten coconut.
Ponera|research|Small and rarely seen. It lives in soil and leaf litter and hunts where others don't look.
Dorylus|data|The driver ant. It hunts in columns so long and dense that everything in the way is gone through.
Cata|write|When rain floods its bamboo nest, one species drinks the water and goes outside to pee it out. A tidy home, whatever it takes.
Campo|build|The carpenter ant. It carves smooth galleries into wood and throws the shavings out.
Solen|fix|The fire ant. In a flood the whole colony links up into a raft and stays afloat.
Crema|design|The acrobat ant. It lifts its heart-shaped back end right over its head.
Poly|design|Spines on its back and, in many species, a coat of gold or silver hair. The best dressed of them all.
Mecia|check|The bulldog ant of Australia. It sees far better than most ants and will follow you with its eyes.
Odon|fix|The trap-jaw ant. Its jaws snap shut in a fraction of a millisecond, among the fastest moves of any animal.
Harpe|plan|When the queen dies, workers duel for her place. The winners' brains shrink by about a fifth, and grow back if they step down.
Pogo|data|It sends out foragers by how fast the last ones return, much as the internet paces its traffic.
Cepha|check|The turtle ant. Its guards close the nest door with their own flat heads. Nothing gets past.
Acro|check|A leafcutter with a pharmacy. Bacteria on its body make antibiotics that keep mould out of its garden.
Dino|build|One of the largest ants, over 3 cm long. It has no separate queen, and each hunts alone.
Para|check|The bullet ant. Its sting is rated among the most painful of all insects, so nobody argues.
Dolich|data|Some of its species are true nomads: they carry their mealybugs to fresh plants when the old ones run dry.
Linep|plan|The Argentine ant. In southern Europe its nests act as one colony along thousands of kilometres of coast.
Giga|research|It has the largest eyes of any ant, and it can jump. It looks first, then leaps.
Strumi|fix|A tiny hunter with trap jaws. It creeps up on springtails and hits in one precise snap.
Neiva|research|An army ant that sees almost nothing. It follows scent trails, mostly at night, and still finds its way.
Glyphi|research|The desert ant. It wanders far for food, counts its steps, reads the sky, and walks straight home.
Cocy|data|The honeypot ant. Some workers hang from the ceiling as living jars and keep food for the whole colony.
Daceton|plan|It hunts by sight in the treetops. Together, a group brings down prey many times its own weight.
`
const ALL = Object.fromEntries(LORE.trim().split('\n').map(l => { const [name, kind, why] = l.split('|'); return [name, { kind, why }] }))
/** The story of a name, or nothing for one of your own. */
export const lore = name => ALL[name.replace(/ \d+$/, '')]
