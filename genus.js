// What the agents are called: a short name, and the genus of ants it stands for. The first 32 have a build of their own and are used first.
export const GENUS = `
Atta=Atta Lasius=Lasius Messor=Messor Formica=Formica Myrmica=Myrmica Eciton=Eciton Pheido=Pheidole
Oeco=Oecophylla Tepi=Tapinoma Ponera=Ponera Dorylus=Dorylus Cata=Cataulacus Campo=Camponotus Solen=Solenopsis
Crema=Crematogaster Poly=Polyrhachis Mecia=Myrmecia Odon=Odontomachus Harpe=Harpegnathos Pogo=Pogonomyrmex Cepha=Cephalotes
Acro=Acromyrmex Dino=Dinoponera Para=Paraponera Dolich=Dolichoderus Linep=Linepithema Giga=Gigantiops Strumi=Strumigenys
Neiva=Neivamyrmex Glyphi=Cataglyphis Cocy=Myrmecocystus Daceton=Daceton Tetra=Tetramorium Apha=Aphaenogaster Lepto=Leptothorax
Temno=Temnothorax Mono=Monomorium Cardio=Cardiocondyla Irido=Iridomyrmex Azteca=Azteca Pseudo=Pseudomyrmex Trapo=Tetraponera
Cypho=Cyphomyrmex Trachy=Trachymyrmex Anoche=Anochetus Neopo=Neoponera Pachy=Pachycondyla Genys=Leptogenys Diaca=Diacamma
Platy=Platythyrea Hypo=Hypoponera Cera=Cerapachys Ocera=Ooceraea Aenic=Aenictus Labidus=Labidus Noma=Nomamyrmex
Chelio=Cheliomyrmex Nilla=Leptanilla Ambly=Amblyopone Tomma=Stigmatomma Proce=Proceratium Disco=Discothyrea Gnamp=Gnamptogenys
Ecta=Ectatomma Rhyti=Rhytidoponera Tero=Heteroponera Notho=Nothomyrmecia Priono=Prionomyrmex Profo=Proformica Ergus=Polyergus
Rosso=Rossomyrmex Plagio=Plagiolepis Anoplo=Anoplolepis Nyla=Nylanderia Trechi=Paratrechina Preno=Prenolepis Brachy=Brachymyrmex
Pyga=Acropyga Lachi=Myrmelachista Opis=Opisthopsis Calo=Calomyrmex Echi=Echinopla Noto=Notostigma Melo=Melophorus
Macros=Stigmacros Liome=Liometopum Techno=Technomyrmex Oche=Ochetellus Phili=Philidris Papy=Papyrius Tomyr=Leptomyrmex
Frogga=Froggattella Bothri=Bothriomyrmex Dory=Dorymyrmex Forel=Forelius Manica=Manica Stena=Stenamma Novo=Novomessor
Vero=Veromessor Gonio=Goniomma Oxyo=Oxyopomyrmex Vollen=Vollenhovia Podo=Podomyrma Mera=Meranoplus Mayri=Mayriella
Careba=Carebara Pristo=Pristomyrmex Mecina=Myrmecina Acan=Acanthomyrmex Lordo=Lordomyrma Orecto=Orectognathus Cantho=Acanthognathus
Basi=Basiceros Octo=Octostruma Wasma=Wasmannia Cheto=Ochetomyrmex Allo=Allomerus Blepha=Blepharidatta Apte=Apterostigma
Myco=Mycocepurus Seri=Sericomyrmex Xenus=Formicoxenus Harpa=Harpagoxenus Moxen=Myrmoxenus Simo=Simopone Lipo=Lioponera
Centro=Centromyrmex Ophtha=Ophthalmopone Mega=Megaponera`
const FULL = Object.fromEntries(GENUS.trim().split(/\s+/).map(p => p.split('=')))
/** The full Latin name behind a short one; a name of your own stays as it is. */
export const genus = name => { const [, a, n] = /^(.*?)( \d+)?$/.exec(name); return (FULL[a] || a) + (n || '') }
