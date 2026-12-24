/* Platform 12: the CBSE Class 12 subjects, from the official 2026-27 curriculum (cbseacademic.nic.in) and the 2027 date sheet.
   The ISC subjects are in syllabus.js. Both end up in window.SYL, and a subject's id says which board it is from: every CBSE id starts with "cb", no ISC id does.
   A rider's progress is saved as {id}-{chapter number}, topic by topic number: only add chapters at the end of a subject and topics at the end of a chapter,
   or ticks people have saved will move to something else. Ids are small letters only (the page's address uses them).

   S(id, name, badge, Japanese name, colour, exam date, group, text). In the text "# " starts a chapter and " | " separates its topics.
   Every subject gets a last chapter, Board practice, by itself. */
(function(){
const out=[];
const S=(id,name,b,jp,c,exam,g,text)=>{const ch=[];
  text.trim().split('\n').forEach(l=>{l=l.trim();if(!l)return;if(l[0]==='#')ch.push({n:l.slice(1).trim(),s:[]});else ch[ch.length-1].s.push(...l.split(' | ').map(x=>x.trim()).filter(Boolean))});
  ch.push({n:'Board practice',s:['Official CBSE sample paper','Marking scheme: see how answers earn marks','Past board papers (3+)','One full paper against the clock']});
  out.push({id,name,b,jp,c,exam,g,bd:'CBSE',ch})};

/* ================= English and Hindi: one of these is the first subject ================= */
S('cbenglish','English Core','E','英語','#e6261f','2027-03-05','Languages',`
# Reading comprehension
Unseen passage: factual, descriptive or literary | Case-based passage with data or charts | Working out word meanings from the passage | Short answers in 40 to 50 words
# Writing: notice and invitation
Notice (50 words) | Formal invitation | Informal invitation | Replies to invitations: accepting and declining
# Writing: letters
Job application with bio-data or résumé | Letter to the editor | Timed letter practice (120 to 150 words)
# Writing: article and report
Article writing | Report writing | Timed practice (120 to 150 words)
# Flamingo prose 1
The Last Lesson (Alphonse Daudet) | Lost Spring (Anees Jung) | Deep Water (William Douglas) | The Rattrap (Selma Lagerlöf)
# Flamingo prose 2
Indigo (Louis Fischer) | Poets and Pancakes (Asokamitran) | The Interview (Christopher Silvester, Umberto Eco) | Going Places (A. R. Barton)
# Flamingo poetry
My Mother at Sixty-six (Kamala Das) | Keeping Quiet (Pablo Neruda) | A Thing of Beauty (John Keats) | A Roadside Stand (Robert Frost) | Aunt Jennifer's Tigers (Adrienne Rich) | Poetic devices in all five poems
# Vistas
The Third Level (Jack Finney) | The Tiger King (Kalki) | Journey to the End of the Earth (Tishani Doshi) | The Enemy (Pearl S. Buck) | On the Face of It (Susan Hill) | Memories of Childhood: The Cutting of My Long Hair (Zitkala-Sa) | Memories of Childhood: We Too Are Human Beings (Bama)
# Literature answers
Extract questions: poetry | Extract questions: prose | Short answers in 40 to 50 words | Long answers in 120 to 150 words
# Internal assessment
Listening | Speaking | Project report | Viva on the project
`);
S('cbeleng','English Elective','EE','英文学','#b23a48','2027-03-05','Languages',`
# Reading
Unseen literary or discursive passage | Unseen poem | Case-based passage with a visual
# Applied grammar
Transformation of sentences
# Creative writing
Discursive writing (120 to 150 words) | Interpretative writing (120 to 150 words) | Essay | Article | Report | Speech
# Kaleidoscope: short stories
I Sell my Dreams (Gabriel García Márquez) | Eveline (James Joyce) | A Wedding in Brownsville (Isaac Bashevis Singer)
# Kaleidoscope: poetry
A Lecture Upon the Shadow (John Donne) | Poems by Milton | Poems by Blake | Kubla Khan (S. T. Coleridge) | Trees (Emily Dickinson) | The Wild Swans at Coole (W. B. Yeats) | Time and Time Again (A. K. Ramanujan)
# Kaleidoscope: non-fiction
Freedom (George Bernard Shaw) | The Mark on the Wall (Virginia Woolf) | Film-making (Ingmar Bergman) | Why the Novel Matters (D. H. Lawrence) | The Argumentative Indian (Amartya Sen)
# Kaleidoscope: drama
Chandalika (Rabindranath Tagore)
# Novel: A Tiger for Malgudi or The Financial Expert (R. K. Narayan)
Plot, read once through | Characters | Themes | Short answers | Long answers
# Seminar
Review of a book, play, story or novel | Poetry reading | Review of a film or play | Theatre workshop
`);
S('cbhindi','Hindi Core','HI','ヒンディー語','#f4511e','2027-03-13','Languages',`
# अपठित बोध (Unseen reading)
अपठित गद्यांश | अपठित पद्यांश
# अभिव्यक्ति और माध्यम (Media and writing)
विभिन्न माध्यमों के लिए लेखन | पत्रकारीय लेखन के विभिन्न रूप और लेखन प्रक्रिया | विशेष लेखन: स्वरूप और प्रकार | कैसे करें कहानी का नाट्य रूपांतरण | कैसे बनता है रेडियो नाटक | नए और अप्रत्याशित विषयों पर लेखन | रचनात्मक लेखन (लगभग 120 शब्द)
# आरोह 2: काव्य खंड 1
आत्मपरिचय; दिन जल्दी-जल्दी ढलता है (हरिवंश राय बच्चन) | पतंग (आलोक धन्वा) | कविता के बहाने; बात सीधी थी पर (कुँवर नारायण) | कैमरे में बंद अपाहिज (रघुवीर सहाय) | उषा (शमशेर बहादुर सिंह)
# आरोह 2: काव्य खंड 2
बादल राग (सूर्यकांत त्रिपाठी 'निराला') | कवितावली; लक्ष्मण-मूर्च्छा और राम का विलाप (तुलसीदास) | रुबाइयाँ (फ़िराक़ गोरखपुरी) | छोटा मेरा खेत; बगुलों के पंख (उमाशंकर जोशी)
# आरोह 2: गद्य खंड
भक्तिन (महादेवी वर्मा) | बाज़ार दर्शन (जैनेंद्र कुमार) | काले मेघा पानी दे (धर्मवीर भारती) | पहलवान की ढोलक (फणीश्वर नाथ रेणु) | शिरीष के फूल (हजारी प्रसाद द्विवेदी) | श्रम विभाजन और जाति-प्रथा; मेरी कल्पना का आदर्श समाज (बाबा साहेब भीमराव आंबेडकर)
# वितान 2
सिल्वर वैडिंग (मनोहर श्याम जोशी) | जूझ (आनंद यादव) | अतीत में दबे पाँव (ओम थानवी)
# Internal assessment
Listening and speaking (श्रवण और वाचन) | Project work (परियोजना कार्य)
`);
S('cbhindiel','Hindi Elective','HE','ヒンディー文学','#d84315','2027-03-13','Languages',`
# अपठित बोध (Unseen reading)
अपठित गद्यांश | अपठित काव्यांश
# अभिव्यक्ति और माध्यम (Media and writing)
विभिन्न माध्यमों के लिए लेखन | पत्रकारीय लेखन के विभिन्न रूप और लेखन प्रक्रिया | विशेष लेखन: स्वरूप और प्रकार | कविता, नाटक और कहानी का लेखन | रचनात्मक लेखन (लगभग 100 शब्द)
# अंतरा 2: आधुनिक कविता
देवसेना का गीत; कार्नेलिया का गीत (जयशंकर प्रसाद) | सरोज स्मृति (सूर्यकांत त्रिपाठी 'निराला') | यह दीप अकेला; मैंने देखा, एक बूँद (अज्ञेय) | बनारस; दिशा (केदारनाथ सिंह) | वसंत आया; तोड़ो (रघुवीर सहाय)
# अंतरा 2: प्राचीन कविता
भरत-राम का प्रेम; पद (तुलसीदास) | बारहमासा (मलिक मुहम्मद जायसी) | पद (विद्यापति) | कवित्त (घनानंद)
# अंतरा 2: गद्य खंड
प्रेमघन की छाया-स्मृति (रामचंद्र शुक्ल) | सुमिरिनी के मनके (पंडित चंद्रधर शर्मा गुलेरी) | संवदिया (फणीश्वर नाथ रेणु) | गांधी, नेहरू और यास्सेर अराफ़ात (भीष्म साहनी) | शेर, पहचान, चार हाथ, साझा (असगर वजाहत) | जहाँ कोई वापसी नहीं (निर्मल वर्मा) | दूसरा देवदास (ममता कालिया) | कुटज (हजारी प्रसाद द्विवेदी)
# अंतराल 2
सूरदास की झोंपड़ी (प्रेमचंद) | बिस्कोहर की माटी (विश्वनाथ त्रिपाठी) | अपना मालवा: खाऊ-उजाड़ू सभ्यता में (प्रभाष जोशी)
# Internal assessment
Listening and speaking (श्रवण और वाचन) | Project work (परियोजना कार्य)
`);

/* ================= Sciences ================= */
S('cbphysics','Physics','P','物理','#0a5cff','2027-02-16','Sciences',`
# Electric Charges and Fields
Electric charge and its conservation | Coulomb's law; forces between multiple charges | Superposition principle; continuous charge distribution | Electric field; field of a point charge; field lines | Electric dipole and the field due to it | Torque on a dipole in a uniform field | Electric flux; Gauss's theorem | Gauss: infinitely long straight wire | Gauss: uniformly charged infinite plane sheet | Gauss: thin spherical shell (inside and outside) | Numericals practice
# Electrostatic Potential and Capacitance
Potential and potential difference; potential of a point charge | Potential due to a dipole and a system of charges | Equipotential surfaces | Potential energy of two point charges and of a dipole in a field | Conductors and insulators; free and bound charges in a conductor | Dielectrics and electric polarisation | Capacitors in series and in parallel | Parallel plate capacitor, with and without a dielectric | Energy stored in a capacitor | Numericals practice
# Current Electricity
Electric current; drift velocity, mobility and their relation with current | Ohm's law; V-I characteristics (linear and non-linear) | Electrical energy and power | Resistivity, conductivity and temperature dependence of resistance | Internal resistance, potential difference and emf of a cell | Cells in series and in parallel | Kirchhoff's rules | Wheatstone bridge | Numericals practice
# Moving Charges and Magnetism
Magnetic field; Oersted's experiment | Biot-Savart law; current-carrying circular loop | Ampere's law; infinitely long straight wire | Straight solenoid | Force on a moving charge in uniform magnetic and electric fields | Force on a current-carrying conductor | Force between two parallel conductors; definition of the ampere | Torque on a current loop; the loop as a magnetic dipole | Moving coil galvanometer: sensitivity, conversion to ammeter and voltmeter | Numericals practice
# Magnetism and Matter
Bar magnet as an equivalent solenoid | Field of a magnetic dipole along its axis and perpendicular to it | Torque on a magnetic dipole in a uniform field | Magnetic field lines | Magnetisation; para-, dia- and ferromagnetic substances with examples | Effect of temperature on magnetic properties
# Electromagnetic Induction
Faraday's laws | Induced emf and current | Lenz's law | Self-induction | Mutual induction | Numericals practice
# Alternating Current
Peak and rms value of current and voltage | Reactance and impedance | LCR series circuit (phasors only) | Resonance | Power in AC circuits; power factor; wattless current | AC generator | Transformer | Numericals practice
# Electromagnetic Waves
Need for displacement current (basic idea) | Characteristics of EM waves; their transverse nature | EM spectrum, radio waves to gamma rays, with uses
# Ray Optics and Optical Instruments
Reflection by spherical mirrors; mirror formula | Refraction; total internal reflection; optical fibres | Refraction at spherical surfaces | Lenses; thin lens formula; lens maker's formula | Magnification; power of a lens; thin lenses in contact | Refraction through a prism | Microscopes and their magnifying power | Astronomical telescopes, reflecting and refracting | Ray diagrams practice | Numericals practice
# Wave Optics
Wavefront and Huygens' principle | Reflection and refraction proved with Huygens' principle | Interference; Young's double slit experiment and fringe width | Coherent sources and sustained interference | Diffraction at a single slit; width of the central maximum | Numericals practice
# Dual Nature of Radiation and Matter
Dual nature of radiation | Photoelectric effect; Hertz and Lenard's observations | Einstein's photoelectric equation; particle nature of light | Experimental study of the photoelectric effect | Matter waves; de Broglie relation | Numericals practice
# Atoms
Alpha-particle scattering; Rutherford's model | Bohr model of the hydrogen atom | Radius, velocity and energy of the nth orbit | Hydrogen line spectra (qualitative) | Numericals practice
# Nuclei
Composition and size of the nucleus | Nuclear force | Mass-energy relation; mass defect | Binding energy per nucleon and its variation with mass number | Nuclear fission and fusion | Numericals practice
# Semiconductor Electronics
Energy bands in conductors, semiconductors and insulators | Intrinsic and extrinsic semiconductors, p and n type | p-n junction | I-V characteristics of a diode in forward and reverse bias | Junction diode as a rectifier
# Practical exam
8 experiments written up (4 from each section) | 6 activities written up (3 from each section) | Project | Viva preparation
`);
S('cbchemistry','Chemistry','C','化学','#00a05a','2027-02-27','Sciences',`
# Solutions
Types of solutions | Expressing concentration | Solubility; Henry's law | Vapour pressure of liquid solutions; Raoult's law | Ideal and non-ideal solutions | Colligative properties; finding molar mass | Abnormal molar masses; van 't Hoff factor | Numericals practice
# Electrochemistry
Electrochemical and galvanic cells | Nernst equation | Conductance of electrolytic solutions; Kohlrausch's law | Electrolytic cells and electrolysis | Batteries | Fuel cells | Corrosion | Numericals practice
# Chemical Kinetics
Rate of a chemical reaction | Factors influencing the rate | Integrated rate equations (zero and first order); half-life | Temperature dependence; Arrhenius equation | Collision theory | Numericals practice
# The d- and f-Block Elements
Position in the periodic table | Electronic configuration of the d-block | General properties of transition elements | Important compounds of transition elements | Lanthanoids | Actinoids | Applications of d- and f-block elements
# Coordination Compounds
Werner's theory | Definitions of important terms | Nomenclature | Isomerism | Bonding: valence bond and crystal field theory | Bonding in metal carbonyls | Importance and applications
# Haloalkanes and Haloarenes
Classification | Nomenclature | Nature of the C-X bond | Preparation of haloalkanes | Preparation of haloarenes | Physical properties | Chemical reactions; SN1 and SN2 mechanisms | Polyhalogen compounds
# Alcohols, Phenols and Ethers
Classification | Nomenclature | Structures of functional groups | Alcohols and phenols: preparation and reactions | Commercially important alcohols | Ethers: preparation and reactions
# Aldehydes, Ketones and Carboxylic Acids
Carbonyl group: structure and nomenclature | Preparation of aldehydes and ketones | Physical properties and reactions of aldehydes and ketones | Uses of aldehydes and ketones | Carboxyl group: structure and nomenclature | Preparation of carboxylic acids | Physical properties and reactions of carboxylic acids | Uses of carboxylic acids
# Amines
Structure and classification | Nomenclature | Preparation | Physical properties | Chemical reactions | Diazonium salts: preparation, properties and reactions | Diazonium salts in making aromatic compounds
# Biomolecules
Carbohydrates | Proteins | Enzymes | Vitamins | Nucleic acids | Hormones
# Organic revision
Name reactions list | Conversions practice | Telling compounds apart by chemical tests | Reasoning questions: acidity, basicity, boiling point
# Practical exam
Titration: concentration of KMnO₄ solution | Salt analysis | Tests for functional groups | Tests for carbohydrates, fats and proteins | Experiments: kinetics, thermochemistry, electrochemistry, chromatography | Project and viva
`);
S('cbmaths','Mathematics','M','数学','#7b3fe4','2027-03-09','Sciences',`
# Relations and Functions
Types of relations: reflexive, symmetric, transitive | Equivalence relations | One-to-one functions | Onto functions | NCERT exercises
# Inverse Trigonometric Functions
Definition, domain and range | Principal value branch | Graphs of inverse trigonometric functions | NCERT exercises
# Matrices
Concept, notation, order and equality | Types of matrices; zero and identity matrix | Transpose; symmetric and skew-symmetric matrices | Addition, multiplication and multiplication by a scalar | Properties; non-commutativity of multiplication | Non-zero matrices whose product is zero | Invertible matrices; uniqueness of the inverse | NCERT exercises
# Determinants
Determinant of a square matrix (up to 3 × 3) | Minors and cofactors | Area of a triangle | Adjoint and inverse | Consistency and number of solutions of a system | Solving equations with the inverse of a matrix | NCERT exercises
# Continuity and Differentiability
Continuity | Differentiability | Chain rule | Derivatives of inverse trigonometric functions | Implicit functions | Exponential and logarithmic functions | Logarithmic differentiation | Functions in parametric form | Second order derivatives | NCERT exercises
# Applications of Derivatives
Rate of change | Increasing and decreasing functions | Maxima and minima: first derivative test | Maxima and minima: second derivative test | Real-life word problems | NCERT exercises
# Integrals
Integration as the inverse of differentiation | Substitution | Partial fractions | Integration by parts | Standard forms | Fundamental theorem of calculus | Definite integrals: basic properties and evaluation | NCERT exercises
# Applications of Integrals
Area under lines | Area under circles, parabolas and ellipses (standard form) | NCERT exercises
# Differential Equations
Order and degree | General and particular solutions | Separation of variables | Homogeneous equations of first order and degree | Linear equations of first order | NCERT exercises
# Vectors
Vectors and scalars; magnitude and direction | Direction cosines and direction ratios | Types of vectors; position vector; components | Addition and multiplication by a scalar | Section formula | Scalar (dot) product | Vector (cross) product | NCERT exercises
# Three-dimensional Geometry
Direction cosines and ratios of a line through two points | Cartesian and vector equation of a line | Skew lines | Shortest distance between two lines | Angle between two lines | NCERT exercises
# Linear Programming
Constraints, objective function, optimisation | Graphical method in two variables | Feasible and infeasible regions, bounded and unbounded | Feasible and optimal solutions | NCERT exercises
# Probability
Conditional probability | Multiplication theorem | Independent events | Theorem of total probability | Bayes' theorem | NCERT exercises
`);
S('cbapplmaths','Applied Mathematics','AM','応用数学','#7e57c2','2027-03-09','Sciences',`
# Numbers, Quantification and Numerical Applications
Modulo arithmetic | Congruence modulo | Alligation and mixture | Boats and streams | Pipes and cisterns | Races and games | Numerical inequalities
# Algebra
Matrices and their types | Equality, transpose, symmetric and skew-symmetric matrices | Algebra of matrices | Determinants | Inverse of a matrix | Simultaneous equations: matrix method and Cramer's rule
# Calculus: Differentiation
Derivatives up to second order | Application of derivatives | Marginal cost and marginal revenue | Increasing and decreasing functions | Maxima and minima
# Calculus: Integration and Differential Equations
Integration | Indefinite integrals as a family of curves | Definite integrals as area under the curve | Application of integration | Differential equations | Formulating and solving differential equations
# Probability Distributions
Probability distribution | Mathematical expectation | Variance | Binomial distribution | Poisson distribution | Normal distribution
# Inferential Statistics
Population and sample | Parameter, statistic and statistical inference | One-sample t-test
# Time-based Data
Time series | Components of a time series | Time series analysis for univariate data | Secular trend | Methods of measuring trend
# Financial Mathematics
Perpetuity and sinking funds | Valuation of bonds | Calculation of EMI | Compound annual growth rate | Linear method of depreciation
# Linear Programming
Introduction and related terms | Mathematical formulation | Different types of problems | Graphical method for two variables | Feasible and infeasible regions | Feasible, infeasible and optimal solutions
# Practical work and project
Graphs of functions on a spreadsheet | Probability and dice roll simulation | Matrix product and inverse on a spreadsheet | Stock market data sheet | Project and viva
`);
S('cbbiology','Biology','B','生物','#2e9d5b','2027-03-25','Sciences',`
# Sexual Reproduction in Flowering Plants
Flower structure | Development of male and female gametophytes | Pollination: types, agents and examples | Outbreeding devices; pollen-pistil interaction | Double fertilisation | Endosperm, embryo, seed and fruit | Apomixis, parthenocarpy and polyembryony | Significance of seed dispersal and fruit formation
# Human Reproduction
Male and female reproductive systems | Microscopic anatomy of testis and ovary | Spermatogenesis and oogenesis | Menstrual cycle | Fertilisation and development up to the blastocyst; implantation | Pregnancy and placenta formation | Parturition and lactation
# Reproductive Health
Need for reproductive health; preventing STDs | Birth control: need and methods | Contraception and MTP | Amniocentesis | Infertility and assisted reproduction: IVF, ZIFT, GIFT
# Principles of Inheritance and Variation
Mendelian inheritance | Incomplete dominance and co-dominance | Multiple alleles and blood groups; pleiotropy | Polygenic inheritance | Chromosome theory; chromosomes and genes | Sex determination in humans, birds and honey bees | Linkage and crossing over | Sex-linked inheritance: haemophilia, colour blindness | Mendelian disorders: thalassaemia | Chromosomal disorders: Down's, Turner's, Klinefelter's | Pedigree and cross problems practice
# Molecular Basis of Inheritance
Search for the genetic material; DNA as the genetic material | Structure of DNA and RNA; DNA packaging | DNA replication | Central dogma; transcription | Genetic code | Translation | Gene expression and regulation: lac operon | Human and rice genome projects | DNA fingerprinting
# Evolution
Origin of life | Evidence: palaeontology, comparative anatomy, embryology, molecular | Darwin's contribution; modern synthetic theory | Variation and natural selection, with types and examples | Gene flow and genetic drift | Hardy-Weinberg principle | Adaptive radiation | Human evolution
# Human Health and Diseases
Pathogens and parasites: malaria, dengue, chikungunya, filariasis, ascariasis | Typhoid, pneumonia, common cold, amoebiasis, ringworm | Basic immunology; vaccines | Cancer | HIV and AIDS | Adolescence, drug and alcohol abuse
# Microbes in Human Welfare
Food processing and industrial production | Sewage treatment | Energy generation | Bio-control agents and bio-fertilisers | Antibiotics: production and judicious use
# Biotechnology: Principles and Processes
Genetic engineering | Recombinant DNA technology: tools | Recombinant DNA technology: steps
# Biotechnology and its Applications
Human insulin and vaccine production | Stem cell technology and gene therapy | Genetically modified organisms; Bt crops | Transgenic animals | Biosafety issues, biopiracy and patents
# Organisms and Populations
Mutualism and competition | Predation and parasitism | Population growth, birth rate and death rate | Age distribution
# Ecosystem
Patterns and components | Productivity and decomposition | Energy flow | Pyramids of number, biomass and energy
# Biodiversity and its Conservation
Concept, patterns and importance | Loss of biodiversity | Hotspots, endangered organisms, extinction, Red Data Book | Sacred groves, biosphere reserves, national parks, sanctuaries, Ramsar sites
# Practical exam
Slides: pollen germination, mitosis in onion root tip | Quadrat method: population density and frequency | Isolating DNA from plant material | Spotting | Investigatory project | Record and viva
`);
S('cbcs','Computer Science','CS','情報','#4b6cff','2027-03-31','Sciences',`
# Python revision
Class 11 Python: data types, operators and flow of control | Strings, lists, tuples and dictionaries
# Functions
Built-in, module and user-defined functions | Arguments and parameters; default and positional parameters | Returning values; flow of execution | Global and local scope | Output-finding practice
# Exception Handling
Introduction | try, except and finally blocks
# Text Files
Types of file; relative and absolute paths | Opening modes, closing, the with clause | write() and writelines() | read(), readline() and readlines() | seek() and tell() | Changing data in a text file
# Binary Files
Opening modes and closing | pickle: dump() and load() | Read, write, search, append and update
# CSV Files
csv module; opening and closing | writer(), writerow(), writerows() | reader()
# Stack
Concept of a stack | Push and pop | Stack using a list
# Computer Networks: basics
Evolution: ARPANET, NSFNET, the Internet | Sender, receiver, message, media, protocols | Bandwidth, data transfer rate, IP address | Circuit and packet switching | Wired and wireless media | Network devices
# Computer Networks: topologies, protocols and web
PAN, LAN, MAN, WAN | Bus, star and tree topologies | HTTP, FTP, PPP, SMTP, TCP/IP, POP3, HTTPS, TELNET, VoIP | WWW, HTML, XML, domain names, URL | Website, browser, server and hosting | Case-based network layout questions
# Database Concepts
Need for databases | Relation, attribute, tuple, domain, degree, cardinality | Candidate, primary, alternate and foreign keys
# SQL
DDL and DML; data types | NOT NULL, UNIQUE and PRIMARY KEY | Creating, using, showing and dropping databases and tables | ALTER TABLE | INSERT, DELETE and UPDATE | SELECT: operators, aliasing, DISTINCT, WHERE, IN, BETWEEN | ORDER BY, LIKE, NULL | Aggregate functions; GROUP BY and HAVING | Cartesian product, equi-join, natural join
# Python with SQL
connect(), cursor(), execute(), commit() | fetchone(), fetchall(), rowcount | Insert, update and delete from Python | %s and format() in queries
# Practical exam
15 Python programs in the report file | 5 sets of SQL queries | 4 Python and SQL programs | Project | Viva preparation
`);
S('cbip','Informatics Practices','IP','情報実習','#3949ab','2027-03-31','Sciences',`
# Pandas: Series
Pandas and Matplotlib; Series and DataFrames | Creating a Series from an ndarray, dictionary or scalar | Mathematical operations | head() and tail() | Selection, indexing and slicing
# Pandas: DataFrames
Creating from a dictionary of Series, a list of dictionaries, text and CSV files | Displaying and iterating | Rows and columns: add, select, delete, rename | head() and tail() | Label indexing and Boolean indexing | Importing and exporting CSV files
# Data Visualisation
Purpose of plotting | Line plot | Bar graph | Histogram | Labels, titles and legends; saving plots
# SQL Functions
Revision of database concepts and Class 11 SQL | Math functions: POWER, ROUND, MOD | Text functions | Date functions | Aggregate functions, COUNT(*)
# SQL Queries
GROUP BY | HAVING | ORDER BY | Two tables: equi-join
# Computer Networks
PAN, LAN, MAN, WAN | Network devices | Star, bus, tree and mesh topologies | Internet, URL, WWW; web, email, chat, VoIP | Website and web page; static and dynamic pages | Web servers and hosting | Browsers: settings, add-ons, plug-ins, cookies
# Societal Impacts
Digital footprint; net and communication etiquette | Data protection; intellectual property rights | Plagiarism, licensing and copyright | Free and open source software | Cybercrime and cyber laws; hacking, phishing, cyberbullying | Overview of the Indian IT Act | E-waste: hazards and management | Health concerns from using technology
# Practical exam
15 Pandas programs | 4 Matplotlib programs | 15 SQL queries | Project | Viva preparation
`);
S('cbbiotech','Biotechnology','BT','バイオ','#00acc1','2027-02-19','Sciences',`
# Recombinant DNA Technology
Tools of recombinant DNA technology | Making an rDNA molecule | Introducing rDNA into host cells | Identifying recombinants | Polymerase chain reaction (PCR) | DNA sequencing
# Protein Structure and Engineering
Introduction to proteins | Structure-function relationship | Characterisation of proteins | Protein-based products | Designing proteins (protein engineering)
# Genomics, Proteomics and Bioinformatics
Gene prediction and counting | Genome similarity, SNPs and comparative genomics | Functional genomics | Proteomics | Information sources | Analysis using bioinformatics tools
# Microbial Cell Culture and its Applications
Microbial nutrition and culture techniques | Measurement and kinetics of growth | Isolation of microbial products | Strain isolation and improvement | Applications of microbial culture
# Plant Cell Culture and Applications
Cell and tissue culture techniques | Applications of cell and tissue culture | Transgenic plants with beneficial traits | Biosafety of transgenic plants
# Animal Cell Culture and Applications
Animal cell culture techniques | Applications of animal cell culture | Stem cell technology
# Practical exam
Plasmid DNA isolation and gel electrophoresis | DNA estimation by UV spectroscopy | Bacteria from curd and staining | Cell viability by Evans blue | NCBI database search and reading a sequencing gel | Project and viva
`);
S('cbeg','Engineering Graphics','EG','工業製図','#546e7a','2027-02-17','Sciences',`
# Isometric Projections of Solids
Constructing an isometric scale | Helping views: triangle, pentagon, hexagon | Prisms and pyramids | Cube, cone, cylinder, sphere and hemisphere | Combination of two solids
# Machine Drawing: parts drawn with instruments
Thread profiles: square, knuckle, B.S.W., metric | Bolts, square and hexagonal head | Nuts and plain washer | Nut and bolt combinations
# Machine Drawing: free-hand sketches
Conventional external and internal threads | Studs | Screws | Rivets
# Assembly and Dis-assembly: bearings
Open bearing | Bush bearing
# Assembly and Dis-assembly: joints
Sleeve and cotter joint | Gib and cotter joint | Turnbuckle | Flange pipe joint
# Practical exam
Machine blocks: views and isometric sketch | Model of a machine block | CAD project | Sessional work and viva
`);

/* ================= Commerce ================= */
const PARTNER=`
# Partnership: Fundamentals
Features of partnership; partnership deed | Indian Partnership Act 1932 when there is no deed | Fixed and fluctuating capital accounts | Profit and Loss Appropriation Account | Guarantee of profits | Past adjustments
# Goodwill
Meaning, nature and factors | Average profit method | Super profit method | Capitalisation method
# Change in Profit-sharing Ratio
Sacrificing and gaining ratio | Revaluation of assets and reassessment of liabilities | Reserves and accumulated profits and losses | Revaluation account and balance sheet
# Admission of a Partner
New profit-sharing ratio | Treatment of goodwill (AS 26) | Revaluation and reserves | Adjusting capital accounts | Balance sheet of the new firm
# Retirement and Death of a Partner
Change in ratio and goodwill | Revaluation and reserves | Adjusting capital accounts; retiring partner's loan account | Deceased partner's share of profit up to death | Deceased partner's capital account and executor's account
# Dissolution of a Partnership Firm
Meaning and types | Realisation account | Partners' capital accounts and bank account
# Accounting for Share Capital
Companies and share capital; equity and preference shares | Issue at par and at premium | Over and under subscription | Calls in advance and in arrears | Issue for consideration other than cash | Private placement, ESOP and sweat equity | Forfeiture and re-issue of shares | Disclosure in the balance sheet (Schedule III)
# Accounting for Debentures
Meaning and types | Issue at par, premium and discount | Issue for consideration other than cash | Issue with terms of redemption | Debentures as collateral security | Interest on debentures | Writing off discount or loss on issue
`;
S('cbaccounts','Accountancy','AC','会計','#c2185b','2027-02-23','Commerce',PARTNER+`
# Financial Statements of a Company
Meaning, nature, uses and importance | Statement of Profit and Loss | Balance sheet: major headings and sub-headings (Schedule III)
# Financial Statement Analysis
Meaning, objectives, importance and limitations | Comparative statements | Common size statements
# Accounting Ratios
Liquidity ratios | Solvency ratios | Activity ratios | Profitability ratios
# Cash Flow Statement
Meaning, objectives and benefits; cash equivalents | Operating activities (indirect method, AS 3) | Investing activities | Financing activities | Adjustments: depreciation, sale of assets, dividend, tax
# Project work
Project file | Viva preparation
`);
S('cbaccountsca','Accountancy (Computerised)','CA','電算会計','#ad1457','2027-02-23','Commerce',PARTNER+`
# Overview of a Computerised Accounting System
Introduction and application | Features | Structure | Software: generic, specific, tailored
# Accounting with Spreadsheets
Concept and features | Bank reconciliation statement and asset accounting | Loan repayment schedule and ratio analysis | Graphs, charts and diagrams
# Using a Computerised Accounting System
Installation; codes and hierarchy of account heads | Creating accounts | Data entry, validation and verification | Adjusting, closing and opening entries | Final accounts | Need for security and security features
# Practical work
Practical file | Viva preparation
`);
S('cbbst','Business Studies','BS','経営','#e07a00','2027-04-01','Commerce',`
# Nature and Significance of Management
Concept, objectives and importance | Effectiveness and efficiency | Management as science, art and profession | Levels of management | Functions of management | Coordination
# Principles of Management
Concept and significance | Fayol's principles | Taylor's scientific management: principles and techniques | Fayol and Taylor compared
# Business Environment
Concept and importance | Economic, social, technological, political and legal dimensions | Demonetisation: concept and features
# Planning
Concept, importance and limitations | Planning process | Single-use and standing plans | Objectives, strategy, policy, procedure, method, rule, budget, programme
# Organising
Concept and importance | Organising process | Functional and divisional structure | Formal and informal organisation | Delegation: concept, elements, importance | Decentralisation; compared with delegation
# Staffing
Concept and importance; part of human resource management | Staffing process | Recruitment: internal and external sources | Selection process | Training and development | On-the-job and off-the-job methods
# Directing
Concept, importance and elements | Motivation; Maslow's hierarchy of needs | Financial and non-financial incentives | Leadership styles | Communication: formal and informal | Barriers to communication and how to overcome them
# Controlling
Concept and importance | Relationship between planning and controlling | Steps in the process of control
# Financial Management
Concept, role and objectives | Investment, financing and dividend decisions | Financial planning | Capital structure | Fixed and working capital
# Financial Markets
Concept; money market | Capital market: primary and secondary | Capital market and money market compared | Stock exchange: functions and trading procedure | Depository services and demat account | SEBI: objectives and functions
# Marketing Management
Marketing: concept, functions and philosophies | Marketing mix | Product: branding, labelling, packaging | Price: factors | Physical distribution and channels | Promotion: advertising, personal selling, sales promotion, public relations
# Consumer Protection
Concept and importance | Consumer Protection Act 2019: scope and meaning of consumer | Consumer rights and responsibilities | Who can file a complaint, and against whom | Redressal machinery and remedies | Consumer awareness; organisations and NGOs
# Project work
Project file | Viva preparation
`);
S('cbeconomics','Economics','EC','経済','#00897b','2027-03-16','Commerce',`
# National Income and Related Aggregates
What macroeconomics is | Consumption and capital goods; final and intermediate goods | Stocks and flows; gross investment and depreciation | Circular flow of income (two sectors) | Value added method | Expenditure method | Income method | GNP, NNP, GDP and NDP at market price and factor cost | Real and nominal GDP; GDP deflator; GDP and welfare | Numericals practice
# Money and Banking
Meaning and functions of money | Supply of money | Money creation by commercial banks | Central bank and its functions (Reserve Bank of India) | Credit control: bank rate, CRR, SLR, repo and reverse repo, open market operations, margin requirement
# Determination of Income and Employment
Aggregate demand and its components | Propensity to consume and to save | Short-run equilibrium output | Investment multiplier | Full employment and involuntary unemployment | Excess and deficient demand, and how to correct them | Numericals practice
# Government Budget and the Economy
Meaning, objectives and components | Revenue and capital receipts | Revenue and capital expenditure | Balanced, surplus and deficit budget | Measures of government deficit
# Balance of Payments
Account: meaning and components | Surplus and deficit | Foreign exchange rate: fixed, flexible and managed floating | How the rate is set in a free market | Merits and demerits of flexible and fixed rates
# Development Experience (1947-90)
Indian economy on the eve of independence | Economic system and goals of the Five Year Plans | Agriculture: features, problems and policies; new agricultural strategy | Industry: IPR 1956; small-scale industries | Foreign trade
# Economic Reforms since 1991
Liberalisation | Privatisation | Globalisation | Appraisal of the reforms | Demonetisation and GST
# Human Capital Formation
How people become a resource | Role in economic development | Growth of the education sector in India
# Rural Development
Credit and marketing; role of cooperatives | Agricultural diversification | Organic farming
# Employment
Workforce participation; formal and informal sectors | Problems and policies
# Sustainable Economic Development
Meaning | Effects of development on resources and environment; global warming
# India and its Neighbours
India and Pakistan | India and China | Growth, population, sectors and human development indicators compared
# Project work
Project file | Viva preparation
`);
S('cbentre','Entrepreneurship','EN','起業','#f9a825','2027-02-19','Commerce',`
# Entrepreneurial Opportunity
Sensing entrepreneurial opportunities | Environment scanning | Problem identification | Idea fields | Spotting trends | Creativity and innovation | Selecting the right opportunity
# Entrepreneurial Planning
Sole proprietorship, partnership and company | Business plan: concept and format | Organisational plan | Operational and production plan | Financial plan | Marketing plan | Human resource plan
# Enterprise Marketing
Marketing and sales strategy | Branding, logo and tagline | Promotion strategy
# Enterprise Growth Strategies
Franchising: concept and types | Advantages and limitations of franchising | Mergers and acquisitions: concept, reasons and types
# Business Arithmetic
Unit of sale and unit cost for several products | Break-even analysis for several products | Working capital | Inventory control and EOQ | Return on investment and return on equity | Numericals practice
# Resource Mobilisation
Capital market | Primary market: methods of issue | Angel investor | Venture capital
# Project work
Project file | Viva preparation
`);

/* ================= Humanities ================= */
S('cbhistory','History','H','歴史','#a1887f','2027-03-27','Humanities',`
# Bricks, Beads and Bones: The Harappan Civilisation
Early urban centres | Subsistence, crafts and trade | Social and economic institutions | How historians and the ASI read the evidence
# Kings, Farmers and Towns (c. 600 BCE-600 CE)
Mahajanapadas and the Mauryan Empire | Economic changes: villages, towns and trade | Inscriptions: how they are read and their limits
# Kinship, Caste and Class (c. 600 BCE-600 CE)
Kinship and marriage rules | Caste and social difference | The Mahabharata as a source
# Thinkers, Beliefs and Buildings (c. 600 BCE-600 CE)
Jainism and Buddhism | Stupas: Sanchi and Amaravati | Sculpture and the stories in it | New religious traditions
# Through the Eyes of Travellers (c. 10th-17th century)
Al-Biruni | Ibn Battuta | François Bernier | What travellers tell us about society
# Bhakti-Sufi Traditions (c. 8th-18th century)
Early Bhakti traditions | Sufism and the Chishti silsila | Kabir, Guru Nanak and Mirabai | Reading devotional texts as sources
# An Imperial Capital: Vijayanagara (c. 14th-16th century)
Rise and fall of the empire | City planning and water management | Royal centre and temples | Travellers' accounts
# Peasants, Zamindars and the State (c. 16th-17th century)
Peasants and agricultural production | Village community; women in agrarian society | Zamindars | Land revenue system; the Ain-i Akbari
# Colonialism and the Countryside
Permanent Settlement in Bengal | Paharias and Santhals | Ryotwari and the Deccan riots | Reading official archives
# Rebels and the Raj: 1857
Pattern of the rebellion; leaders and followers | Awadh in revolt | What the rebels wanted; vision of unity | Repression | Images of the revolt
# Mahatma Gandhi and the National Movement
Gandhi's first movements; Non-cooperation | Salt Satyagraha and Civil Disobedience | Quit India | The last years | Sources: letters, newspapers, biographies
# Framing the Constitution
Making of the Constituent Assembly | Vision of the Constitution | Rights of citizens | Powers of the state; the language question
# Map work
Mature Harappan sites | Mahajanapadas, cities and Ashokan inscriptions | Major Buddhist sites | Kingdoms and cities of medieval India; Babur, Akbar and Aurangzeb | British control and centres of the 1857 revolt | Centres of the National Movement
# Project work
Project file | Viva preparation
`);
S('cbpolsci','Political Science','PS','政治','#5c6bc0','2027-03-19','Humanities',`
# The End of Bipolarity
The Soviet system | Gorbachev and the disintegration | Causes and consequences | Shock therapy | New entities: Russia, Balkan and Central Asian states | India's relations with Russia and other post-communist countries
# Contemporary Centres of Power
European Union | ASEAN | Rise of China as an economic power | Japan and South Korea
# Contemporary South Asia
Military and democracy in Pakistan and Bangladesh | Monarchy and democracy in Nepal | Ethnic conflict and democracy in Sri Lanka | India-Pakistan conflicts | India and its neighbours | Peace and cooperation
# International Organisations
Meaning and importance | Evolution and principal organs of the UN | Reform of the UN | India and UN reforms | IMF, World Bank, WTO, ILO, IAEA | Amnesty International and Human Rights Watch
# Security in the Contemporary World
Meaning and types | Traditional security | Non-traditional security | New sources of threats | Cooperative security | India's security strategy
# Environment and Natural Resources
Environmental concerns | Global commons | Common but differentiated responsibilities | India's stand | Environmental movements | Resource geopolitics | Rights of indigenous peoples
# Globalisation
Concept | Causes and consequences | India and globalisation | Resistance to globalisation
# Challenges of Nation-Building
Three challenges for the new nation | Partition: displacement and rehabilitation | Integration of princely states: Hyderabad and Manipur | Reorganisation of states
# Era of One-Party Dominance
Challenge of building democracy | Congress dominance in the first three elections | Congress as a coalition; managing factions | Emergence of opposition parties
# Politics of Planned Development
Political contestation; ideas of development | Planning Commission | First Five Year Plan; rapid industrialisation
# India's External Relations
International context | Non-alignment and Nehru's role; Afro-Asian unity | China: the 1962 war | Wars and peace with Pakistan; Bangladesh War 1971 | India's nuclear policy
# Challenges to and Restoration of the Congress System
From Nehru to Shastri to Indira Gandhi | Fourth General Election 1967: non-Congressism, coalitions, defections | Split in the Congress; Presidential election 1969 | 1971 election and restoration
# The Crisis of Democratic Order
Background to the Emergency; Gujarat and Bihar movements | Conflict with the judiciary | Declaration and consequences | Lessons of the Emergency | 1977 election and the Janata government
# Regional Aspirations
Region and the nation | Jammu and Kashmir | Punjab | The Northeast: autonomy, secession, movements against outsiders | Assam and national integration
# Recent Developments in Indian Politics
Context of the 1990s | Era of coalitions | Rise of the Backward Classes; Mandal | Communalism, secularism, democracy; the Ayodhya issue | Lok Sabha elections 2004 to 2019 | Growing consensus
# Project work
Project file | Viva preparation
`);
S('cbgeography','Geography','G','地理','#6d8b3a','2027-02-25','Humanities',`
# Human Geography: Nature and Scope
Nature and scope | Naturalisation of humans; humanisation of nature | Approaches and schools of thought | Fields and sub-fields
# The World Population
Distribution and density | Factors influencing distribution | Growth and components of change | Demographic transition | Population control measures
# Human Development
Growth and development | The four pillars | Approaches | Measuring human development: HDI, HPI, GNH | International comparisons
# Primary Activities
Hunting and gathering; pastoralism | Subsistence agriculture | Plantation, extensive grain, mixed and dairy farming | Mediterranean agriculture, market gardening and horticulture | Cooperative and collective farming | Mining
# Secondary Activities
Modern large-scale manufacturing | Factors of industrial location | Classification by size, inputs, output and ownership | High-tech industry
# Tertiary and Quaternary Activities
Types of tertiary activities; trade and services | Tourism; medical services for overseas patients | Quaternary and quinary activities | The digital divide
# World Transport and Communication
Roads | Railways: Trans-Siberian, Trans-Canadian, Australian Trans-Continental | Sea routes, canals and inland waterways | Air routes and pipelines | Satellite communication and cyberspace
# World International Trade
History, reasons and basis | Balance of trade; bilateral and multilateral | Free trade and dumping | WTO and regional trade blocs | Ports and their types
# India: Population
Distribution and density | Growth and its phases | Rural-urban, linguistic and religious composition | Working population; gender sensitivity
# India: Human Settlements
Rural settlements: types and distribution | Urban settlements and evolution of towns | Urbanisation; functional classification of towns | Smart Cities Mission
# India: Land Resources and Agriculture
Land use categories and changes | Common property resources | Cropping seasons and types of farming | Wheat, rice, tea, coffee, cotton, jute, sugarcane and rubber | Growth of output and technology | Problems of agriculture
# India: Water Resources
Surface and ground water | Demand and use | Deterioration of water quality | Conservation: rainwater harvesting and watershed management
# India: Mineral and Energy Resources
Mineral belts | Ferrous, non-ferrous and non-metallic minerals | Conventional energy | Non-conventional energy | Conservation of minerals
# India: Planning and Sustainable Development
Hill area and drought prone area programmes | Sustainable development | Case study: Bharmaur tribal region | Case study: Indira Gandhi Canal command area
# India: Transport and Communication
Road and rail | Pipelines, inland waterways and ocean routes | Air transport | Personal and mass communication
# India: International Trade
Changing pattern of exports and imports | Direction of trade | Seaports, hinterlands and airports
# India: Selected Issues and Problems
Environmental pollution | Urban waste disposal | Rural-urban migration | Problems of slums | Land degradation
# Map work
World: areas of primary activities | World: railways, seaports, airports and waterways | India: population density and crop states | India: mines and oil refineries | India: seaports and international airports
# Practical exam
Data: source and compilation | Data processing: mean, median, mode | Graphs, diagrams and thematic maps | Spatial information technology (GIS) | Practical file and viva
`);
S('cbpsychology','Psychology','PY','心理','#8e24aa','2027-03-02','Humanities',`
# Variations in Psychological Attributes
Individual differences in human functioning | Assessment of psychological attributes | Intelligence: psychometric and information-processing theories | Triarchic theory; multiple intelligences; PASS model | Culture and intelligence | Emotional intelligence | Aptitude: nature and measurement | Creativity
# Self and Personality
Concept of self | Cognitive and behavioural aspects of self | Culture and self | Type and trait approaches | Psychodynamic and post-Freudian approaches | Behavioural, cultural and humanistic approaches | Assessment: self-report, projective techniques, behavioural analysis
# Meeting Life Challenges
Nature, types and sources of stress | Stress and health; general adaptation syndrome | Stress and the immune system; lifestyle | Coping with stress; management techniques | Life skills and positive health
# Psychological Disorders
Concepts of abnormality; historical background | Classification of disorders | Factors underlying abnormal behaviour | Anxiety, obsessive-compulsive and trauma-related disorders | Somatic symptom and dissociative disorders | Depressive and bipolar disorders | Schizophrenia spectrum disorders | Neurodevelopmental, conduct, eating and substance-related disorders
# Therapeutic Approaches
Nature and process of psychotherapy; therapeutic relationship | Behaviour therapy | Cognitive therapy | Humanistic-existential therapy | Alternative therapies | Healing factors and ethics | Rehabilitation of the mentally ill
# Attitude and Social Cognition
Explaining social behaviour | Nature and components of attitudes | Attitude formation and change | Attitude-behaviour relationship | Prejudice and discrimination; handling prejudice
# Social Influence and Group Processes
Nature and formation of groups | Types of groups | Social loafing | Group polarisation
# Practical exam
Case profile | Five psychological tests | Practical file and viva
`);
S('cbsociology','Sociology','SO','社会','#ef6c00','2027-03-30','Humanities',`
# The Demographic Structure of Indian Society
Theories and concepts in demography | Rural-urban linkages and divisions | Population policy in India
# Social Institutions: Continuity and Change
Caste and the caste system | Tribal communities | Family and kinship
# Patterns of Social Inequality and Exclusion
Social inequality and social exclusion | Caste, tribe and the Other Backward Classes | Adivasi struggles | The struggle for women's equality and rights | The struggles of the differently abled
# The Challenges of Cultural Diversity
Cultural communities and the nation state | Regionalism in India | The nation state, religion and identities | Communalism, secularism and the nation state | State and civil society
# Structural Change
Colonialism | Industrialisation | Urbanisation
# Cultural Change
Social reform movements | Sanskritisation and westernisation | Modernisation and secularisation
# Change and Development in Rural Society
Agrarian structure: caste and class | Land reforms and the Green Revolution | Social consequences of the Green Revolution | Transformation in rural society; circulation of labour | Globalisation, liberalisation and rural society
# Change and Development in Industrial Society
From planned industrialisation to liberalisation | How people find jobs | Work processes and working conditions | Home-based work; strikes and unions
# Social Movements
Concept, theories and classification | Environmental movements | Workers' and peasants' movements | Dalit and backward class movements; upper caste responses | Tribal movements | Women's movements in independent India
# Project work
Project file | Viva preparation
`);
S('cblegal','Legal Studies','LS','法学','#37474f','2027-04-08','Humanities',`
# Judiciary
Structure and hierarchy of courts; legal officers | Constitution, roles and impartiality | Appointment, retirement and removal of judges | Tribunals | Courts and judicial review
# Alternative Dispute Resolution
Adversarial and inquisitorial systems | Meaning and scope of ADR | Arbitration | Mediation and conciliation | Lok Adalat | Ombudsman; Lokpal and Lokayukta
# Law of Contract
Formation; intention and consideration | Capacity and consent | Types of contracts | Discharge | Remedies for breach
# Law of Torts
Concept and sources | Intentional torts | Defamation | Negligence | Strict and absolute liability
# Law of Property
Types of property | Who can transfer | Essentials of a valid transfer | Sale, lease, exchange and gift
# Intellectual Property Law
Meaning; international obligations and WIPO | Copyright | Patent | Trademark | Geographical indication and design
# Law and Sustainable Development
International initiatives | Provisions in the Constitution | Environment Protection Act 1986 | Pollution control boards
# Forms of Legal Entities
Sole proprietorship and partnership | Limited liability partnership | Private and public limited company | One person company
# Criminal Laws in India
Objectives and legislation | Intention and motive | Stages of crime | Law of evidence; admissions and confessions
# Human Rights in India
Introduction and history | Preamble and Fundamental Rights | Directive Principles | Fundamental Duties
# Human Rights Violations and Complaint Mechanisms
Quasi-judicial bodies | National Human Rights Commission | Commissions for minorities and women | Commissions for Scheduled Castes and Scheduled Tribes | National Commission for Protection of Child Rights
# International Law
What it is and how it evolved | Sources | International human rights | International law and municipal law | International law and India | Dispute resolution
# Legal Profession in India
Advocates Act 1961; professional ethics | Advertising by lawyers | Liberalisation and globalisation of the profession | Women and the legal profession | Legal education in India, the USA and the UK | Opportunities for law graduates
# Legal Services
Brief history | Free legal aid under criminal law and by the State | Legal aid under the Constitution | NALSA; Legal Services Authorities Act 1987 | Legal aid, social justice and human rights
# Project work
Project file | Viva preparation
`);
S('cbhomesci','Home Science','HS','家庭科','#ec407a','2027-03-11','Humanities',`
# Work, Livelihood and Career
Work and meaningful work; career and livelihood | Traditional occupations; age and gender | Women and work: issues and schemes | Attitudes, life skills and quality of work life | Ergonomics | Entrepreneurship
# Clinical Nutrition and Dietetics
Significance and basic concepts | Diet therapy | Regular and modified diets | Prevention of chronic diseases | Career and scope
# Public Nutrition and Health
Public health nutrition | Nutritional problems of India | Strategies and interventions | Nutrition programmes in India | Career and scope
# Food Processing and Technology
Food science, processing, technology and manufacturing | Importance of processing and preservation | Classification by perishability and processing | Career and scope
# Food Quality and Food Safety
Hazards: physical, chemical, biological | Food infection, intoxication and poisoning | Food standards regulation in India: FSSA 2006 | Codex, ISO and WTO | GMP, GHP and HACCP
# Early Childhood Care and Education
Significance; objectives and guiding principles | Daycare and creche | Career and scope
# Support Services for Children, Youth and Elderly
Why children are vulnerable; ICDS, SOS villages, children's homes, adoption | Why youth are vulnerable; youth programmes | Why the elderly are vulnerable; programmes for them | Career and scope
# Design for Fabric and Apparel
Structural and applied design | Elements of design | Principles of design | Career and scope
# Fashion Design and Merchandising
Fashion terms | Development and evolution of fashion | Fashion merchandising | Fashion retail organisations | Career and scope
# Care and Maintenance of Fabrics in Institutions
Washing, drying and ironing equipment | Institutions | Career and scope
# Hospitality Management
Significance and basic concepts | Front office, housekeeping, food and beverage, support services | Scope
# Consumer Education and Protection
Consumer product, behaviour, forum and problems | Consumer Protection Act; rights and responsibilities | Standardisation marks | Protection councils; scope
# Development Communication and Journalism
Development, development journalism and communication | Methods: campaigns, radio, television, print, ICT | Skills, careers and scope
# Practical exam
Diet modification and supplementary food | Food adulteration tests | Applied textile design; stain removal | Leaflet on consumer protection | Project, file and viva
`);
S('cbktpi','Knowledge Traditions and Practices of India','KT','伝統知','#8d6e63','2027-03-22','Humanities',`
# Agriculture: A Survey
Evolution of agriculture | Practices, history and techniques | Impact on society and environment | Sustainable practices and innovation | Challenges and careers
# Education Systems and Practices
Goals of ancient Indian education | Four ends of education | Guru-shishya tradition | Ancient universities; community support | Impact of British rule and reforms
# Ethics: Individual and Social
Origins of ethics | Individual and social ethics | Four ends of life | Cosmic order (ṛta) | Ideas of ancient texts | Buddhism, Jainism and Sikhism | Bhakti movement; values in the epics
# Martial Arts Tradition
Health and holistic development | Forms and instruments | Self-defence and stress management | Stages of kalarippayattu
# Other Technologies
Harappan technologies | Pottery and glass | Water management | Textile technology | Writing technologies | Gemmology, perfumes and cosmetics
# Internal assessment
Architecture: a survey | Dance: a survey | Language and grammar
`);

/* ================= Languages ================= */
S('cbsanskrit','Sanskrit Core','SA','サンスクリット','#bf6f00','2027-04-06','Languages',`
# अपठितावबोधनम् (Unseen passage)
अपठितः गद्यांशः
# रचनात्मककार्यम् (Writing)
पत्रम् | चित्राधारितवाक्यानि / अनुच्छेदलेखनम् | लघुकथापूर्तिः / वार्तालापपूर्तिः
# अनुप्रयुक्तव्याकरणम् (Applied grammar)
सन्धिः | समासः | प्रत्ययाः | उपपदविभक्तिः | वाच्यपरिवर्तनम्
# भास्वती 2: पाठाः 1-4
अनुशासनम् | मातुराज्ञा गरीयसी | प्रजानुरञ्जको नृपः | दौवारिकस्य निष्ठा
# भास्वती 2: पाठाः 5-8
सूक्तिसौरभम् | नैकेनापि समं गता वसुमती | मदालसा | कार्याकार्यव्यवस्थितिः
# पठितावबोधनम् (Prescribed text answers)
गद्यांशः | पद्यांशः | नाट्यांशः | भावार्थः | अन्वयः | शब्दार्थाः
# संस्कृतसाहित्येतिहासः (History of literature)
महाकाव्यम् | गद्यकाव्यम् एवं चम्पूकाव्यम् | नाट्यसाहित्यम्
`);
S('cbsanskritel','Sanskrit Elective','SE','サンスクリット文学','#a1660b','2027-03-01','Languages',`
# अपठितावबोधनम् (Unseen passage)
अपठितः गद्यांशः
# रचनात्मककार्यम् (Writing)
पत्रम् | अनुच्छेदलेखनम् | अनुवादः
# अनुप्रयुक्तव्याकरणम् (Applied grammar)
Grammar in the prescribed lessons | Practice questions
# शाश्वती 2: पाठाः 1-5
विद्ययाऽमृतमश्नुते | रघुकौत्ससंवादः | बालकौतुकम् | कर्मगौरवम् | शुकनासोपदेशः
# शाश्वती 2: पाठाः 6-9
विक्रमस्यौदार्यम् | कार्यं वा साधयेयं, देहं वा पातयेयम् | दीनबन्धुः श्रीनायारः | योगस्य वैशिष्ट्यम्
# संस्कृतसाहित्येतिहासः (History of literature)
महाकाव्यम् | ऐतिहासिकमहाकाव्यम् | गद्यकाव्यम् एवं चम्पूकाव्यम् | नाट्यसाहित्यम्
# छन्दांसि (Metres)
अनुष्टुप् | उपजातिः | वसन्ततिलका | मालिनी | शिखरिणी | मन्दाक्रान्ता
# अलङ्काराः (Figures of speech)
अनुप्रासः | यमकम् | श्लेषः | उपमा | रूपकम् | उत्प्रेक्षा
`);
S('cburdu','Urdu Core','UR','ウルドゥー語','#1b5e20','2027-03-01','Languages',`
# Reading
Two unseen factual passages
# Writing
Essay | Personal, business and official letters; applications | Precis | Sentences with idiomatic phrases
# Nai Awaaz: prose
Prose lessons, read once through | Extract questions | 100-word essay on content or theme | Short answers
# Nai Awaaz: poetry
Poems, read once through | 100-word essay or value-based question | Very short answers
# Internal assessment
Speaking and listening | Project work
`);
S('cburduel','Urdu Elective','UE','ウルドゥー文学','#33691e','2027-03-01','Languages',`
# Gulistan-e-Adab: prose
Prose lessons, read once through | Extract questions, seen and unseen | 100-word essay on content or theme | Short answers
# Gulistan-e-Adab: poetry
Poems, read once through | Extract questions, seen and unseen | 100-word essay on content or theme | Short answers
# Khayaban-e-Urdu (supplementary reader)
Lessons, read once through | Essay question | Short answers
# History of Urdu Literature
Origin and development of Urdu; Fort William College | Delhi and Lucknow schools | Sir Syed movement | Progressive (Taraqqi Pasand) movement | Lives and work of the authors in the textbook
# Sanaye o Badaye (Literary terms)
Matla, makta, qafiya, radeef, husn-e-matla | Tashbeeh, isteyaara, tazaad | Talmeeh, talli, husn-e-talil, mutaraat-un-nazeer
# Internal assessment
Speaking and listening | Project work
`);
S('cbpunjabi','Punjabi','PA','パンジャーブ語','#f57f17','2027-03-03','Languages',`
# Reading
Unseen passage
# Writing
Letters | Paragraph writing
# Grammar
Transforming sentences | Idioms and proverbs
# Prescribed textbook: poetry
Poems, read once through | Explaining a passage from a poem | Central idea and short questions
# Prescribed textbook: stories
Stories, read once through | Character sketches | Themes | Short answers
# Punjabi culture
Culture lessons, read once through | Short and long answers
# Internal assessment
Project | Viva
`);
S('cbbengali','Bengali','BN','ベンガル語','#e65100','2027-03-03','Languages',`
# Reading
Two unseen passages with grammar questions
# Grammar
Dhwanitattva: apinihiti, abhishruti, swarosangati, swarobhakti | Shabdarthatattva: how meanings change | Proverbs and idioms (list of 50)
# Prose
Aadoroni (Prabhat Kumar Mukhopadhyay) | Holud Pora (Manik Bandyopadhyay) | Haroon Salemer Mashi (Mahasweta Devi)
# Drama
Nana Ranger Din (Ajitesh Bandyopadhyay)
# Poetry
Prarthona (Rabindranath Tagore) | Keno Elo Na (Subhash Mukhopadhyay) | Dhormo (Srijato) | Taar Sange (Pablo Neruda, translated)
# Supplementary reader
Daakghar (Rabindranath Tagore)
# Creative writing
Report: headline, focus and question | Advertisement (50 words)
# Internal assessment
Project | Speaking and listening
`);
S('cbtamil','Tamil','TA','タミル語','#ad1457','2027-03-03','Languages',`
# Reading
Two unseen passages
# Grammar
Correction of errors | Vallinam migum idangal | Types of verbs and sentences | Choosing the correct sentence
# Prose
Namathu Mozhiyin Adaiyaalangalai Meettavar | Matharasa Pattinam | Tamizhar Kudumba Murai | Pandaiya Kalaththu Pallikkudangal | Thiraimozhi
# Poetry 1
Thannaer Ellatha Thamizh; Elanthamizhey | Piragorunaal Kodai; Nedunalvaadai | Thirukkural (Iyal 2) | Virunthinar Illam; Kamba Ramayanam
# Poetry 2
Nagulan Kavithaigal; Kaviyam | Silappathikaaram; Thirukkural (Iyal 4) | Deivamani Maalai; Perumaal Thirumozhi; Devaaram
# Non-detailed text
Thambi Nellaiyapparukku | Muthal Kal | Urimai Thagam | Suriyanai Pirasavikkum Paarai | Nadigar Thilagam
# Creative writing
Letter | Poem or short story | Composition
`);
S('cbtelugu','Telugu (Andhra Pradesh)','TE','テルグ語','#6a1b9a','2027-03-03','Languages',`
# Reading
Unseen prose passage
# Grammar
Metres: Champakamala, Utpalamala, Mattebham, Shardulam, Ataveladi, Tetagiti | Alankaras: Upama, Rupaka, Arthantaranyasa, Slesha, Utpreksha, Atisayokti
# Writing
Essay | Translation from English to Telugu
# Prose
Mana Aatalu | Chaatuvulu | Vemana Kavitvamu | Jatheeyodyama Kavitvam
# Poetry
Sathya Prashastyamu | Hanumat Sandesam | Karma Bhumilo Pusina O Puvva | Eedaari Ekkadikipotundi
# Non-detailed text (Nandini)
Gaveshana | Therichina Kallu | Aasha Khareedu Anaa
# History of Literature
Prabandha age to modern age | Poets: Peddana to Viswanatha Satyanarayana | Satakas | Novel and drama
`);
S('cbtelugutg','Telugu (Telangana)','TT','テルグ語','#7b1fa2','2027-03-03','Languages',`
# Poetry
Sri Krishna Rayabaram | Bhagiratha Prayatnam | Kokila! O Kokila!!
# Prose
Mitralabham | Telangana Sahithi Vikasam | The third prose lesson in Shubhodayam
# Non-detailed text
Yatra Rachana: Na Prathama Videsha Yatra
# History of Literature
Allasani Peddana | Dhurjati | Dasaradhi Krishnamacharyulu | Sri Sri
# Grammar
Metres (chandassu) | Figures of speech: Upama, Atishayokti, Krama, Slesha, Arthantaranyasa
# Writing and reading
Conversation | Translation | Unseen prose
`);
S('cbmarathi','Marathi','MR','マラーティー語','#ff7043','2027-03-03','Languages',`
# Reading
Unseen prose passage | Unseen poem
# Writing
Essay: autobiographical, descriptive, imaginative or reflective | Demand or complaint letter
# Grammar
Synonyms | Samas (compound words) | Voice: kartari, karmani, bhave | Types of sentences | Idioms and phrases
# Prose and story
Aayushya... Anandacha Utsav (Shivraj Gorle) | Veeranna Salami (Anuradha Prabhudesai) | Reshimbandh (Y. M. Pathan) | Dantkatha (Vasant Sabnis) | Gadhi (Pratima Ingole)
# Poetry
Vinchu Chavla (Sant Eknath) | Roj Matit (Kalpana Dudhal) | Re Thamb Jara Aashadhghana (B. B. Borkar) | Rang Maza Vegla (Suresh Bhat) | Aarshatali Stri (Hira Bansode)
# Applied Marathi
Interview | Brochure | Report | Feature writing
`);
S('cbgujarati','Gujarati','GU','グジャラート語','#ffb300','2027-03-03','Languages',`
# Reading
Unseen prose passage | Unseen poem or lyrical prose
# Grammar
Idioms from the textbook | Conjunctions | Correcting sentences | Changing the tense
# Poetry
Pad (Gangasati) | Urmikavya (Sundaram) | Pad (Dula Bhaya Kag) | Sonnet: Vatan no Talav (Ramanik Aralwala) | The other prescribed poems | Short and detailed answers
# Prose
Novel extract (Govardhanram Tripathi) | Narayan Hemchandra (Gandhiji) | Thigdu (Suresh Joshi) | Play (Chandravadan Mehta) | Sketch (Joseph Macwan) | The other prescribed lessons | Detailed answers
# History of Modern Literature
Umashankar Joshi | Govardhanram Tripathi | Dalpatram
# Writing
Essay (200 words) | Report | Official letter
`);
S('cbkannada','Kannada','KN','カンナダ語','#c62828','2027-03-03','Languages',`
# Poetry 1
Vachanas (Basavanna, Urilinga Peddi) | Innu Huttade Irali Naariyarennavolu (Kumaravyasa) | Pageyam Baalakanembare (Puligere Somanatha) | Jaaliya Maradante
# Poetry 2
Habbali Avara Rasaballi | Shilube Eriddaane (K. S. Nisar Ahmed) | Ondu Hoo Hechchige Iduttini | Omme Nagutteve (Sukanya Maruti)
# Prose
Aaykeyide Namma Kaiyalli (Nemichandra) | Kannadavannu Kattuva Kelasa (Ha. Ma. Nayaka) | Dhanigala Belli Lota (H. Nagaveni) | Badukannu Preetisida Santa | Tirulgannadada Belnudi (Muddana)
# Long prose
Krishnegowdana Aane (K. P. Poornachandra Tejaswi)
# Grammar
Vibhakti, opposites and word meanings | Sandhi and samasa | Tatsama-tadbhava, dhatu | Kartari-karmani; changing sentences | Proverbs | Prosody
# Writing and reading
Essay | Letter to the editor or official letter | Seen and unseen passages | Translation from English
# History of Literature
Basavanna | Kumaravyasa
`);
S('cbmalayalam','Malayalam','ML','マラヤーラム語','#2e7d32','2027-03-03','Languages',`
# Reading
Unseen passage
# Writing
Essay (300 words) | Applications, letters to the editor, commercial letters | Paraphrasing | Idioms, proverbs and sentence correction
# Prose
Prakasham Jalam Poleyanu | Avakashangalude Prasnam | Gowli Janmam | Badariyum Parisarangalum | Vangadeyude Hridayathudippukal
# Poetry
Kannadi Kaanmolavum | Kiraatha Vritham | Kesineemozhi | Kollivakkallathonnum | Thenga
# Answers from the textbook
Multiple choice questions | Short answers: prose | Short answers: poetry
`);
S('cbodia','Odia','OD','オディア語','#00838f','2027-03-03','Languages',`
# Reading
Unseen prose passage
# Writing
Essay on a current issue | Official letter
# Grammar
Antonyms | Correcting common errors | Similar words with different meanings | Answer in one word
# Prose
Itihasa | Puspapurare Barshabarana | Tini Tundare | Swadhina Deshare Sikshya Chinta
# Poetry
Badapana | Tapaswinira Patra | Bandira Biraha Byatha | Pingalara Abhisara | Bartta
# Short stories
Sabhya Jamindar | Pataka Uttolana | Roop Narayana Saha | Akasha Kainchha
`);
S('cbassamese','Assamese','AS','アッサム語','#558b2f','2027-03-03','Languages',`
# Reading
Unseen passage with grammar questions
# Writing
Story or essay | Report on a current topic | Proverbs in sentences | Expansion of ideas | Sentence framing
# Grammar
Onomatopoeic words | Echo and imitative words | Satwa and natwa rules | Suffixes: krit and taddhit | Direct and indirect speech
# Prose
Mor Matrimukh Darshan (Lakshminath Bezbarua) | Ananda Ram Barua (Upendra Chandra Lekharu) | Bharatiya Adarsat Bairagya (Tirthanath Sarma)
# Poetry
Bargeet (Madhabdev) | Janatar Ahban (Jyoti Prasad Agarwala) | Ubhati Nahar Kabita (Nabakanta Barua)
`);
S('cbnepali','Nepali','NE','ネパール語','#0277bd','2027-03-03','Languages',`
# Grammar
Chanda: Anustup, Totak, Shikharini | Alankar: Shlesh, Upama, Atishayokti
# Ritu Vichar (Lekhnath Paudyal)
Basanta | Hemanta
# Novel: Juneli Rekha (Indra Sundas)
Story and characters | Seen paragraph questions
# Prativa Parichaya
Lekhnath Paudyal | Balkrishna Sama | Parijat
# Stories
The prescribed story by Balkrishna Sama | Ujyali ko Aansu (Hridaya Chandra Singh Pradhan)
# Essays
Hai Hai Angreji (Laxmiprasad Devkota) | Hamro Rastriya Chad ra Sayapatri Phul (Vishnuram Rai)
# Drama
Introduction to drama | Bandini (Indramani Darnal)
# History of Literature
Introduction to the Nepali language | The Nepali novel
# Writing
Essay | Letter
`);
S('cbfrench','French','FR','フランス語','#1e88e5','2027-03-03','Languages',`
# Comprehension
Seen passage from the prescribed book | Unseen passage
# Writing
Informal letter (80 words) | Story from an outline (120 words)
# Grammar
Tenses | Relative pronouns, simple and composed | Personal pronouns | Direct and reported speech | Interrogative adjectives and pronouns | Prepositions | Negation | Jumbled sentences
# Cours de Langue et de Civilisation Françaises II
Lesson 18 | Lesson 19 | Lesson 20 | Lesson 21 | Lesson 22 | Lesson 23
# Internal assessment
Listening and speaking | Project
`);
S('cbgerman','German','DE','ドイツ語','#455a64','2027-03-03','Languages',`
# Beste Freunde B1.2: Lesson 15, Science fiction
Plans, predictions and speculation | Future tense (werden + infinitive) | als ob + Konjunktiv II | von in place of the genitive
# Lesson 16, Living together
Consequences and alternatives | sodass, so ... dass | Passive in present and past | (an)statt dass, (an)statt ... zu
# Lesson 17, Setting up a house
Rules, feelings and judging behaviour | Passive with modal verbs | Reciprocal verbs
# Lesson 18, Tourism and cultural exchange
Reasons, conditions and negotiating | da and falls | Personal pronouns in accusative and dative | Adjectives and participles as nouns
# Exam skills
Unseen passages | E-mail (80 words) | Dialogue | Grammar mixed practice | Textbook fill-in passages
# Internal assessment
Listening | Speaking | Research project
`);
S('cbspanish','Spanish','ES','スペイン語','#ff6f00','2027-03-03','Languages',`
# Grammar 1
Class 11 grammar revision | Intention and future: ir a, pensar, querer + infinitive | Opinion phrases + indicative
# Grammar 2
Present subjunctive: wishes, necessity, emotion, doubt | Subjunctive with conditions: en caso de que, siempre que | Gerund and participle | Active and passive voice; uses of se
# Reading
Unseen passages
# Writing
Short composition | Longer composition (150 to 180 words)
# Culture and literature
Aztecs, Mayas and Incas | Wars of Independence | Mexican and Cuban Revolutions | Latin American customs and traditions | Octavio Paz | Rubén Darío
`);
S('cbjapanese','Japanese','JA','日本語','#d32f2f','2027-03-03','Languages',`
# Minna no Nihongo: Lessons 29-31
Lesson 29: ～ています, ～てしまいます | Lesson 30: ～てあります, ～ておきます | Lesson 31: volitional form, つもり, 予定
# Minna no Nihongo: Lessons 32-34
Lesson 32: ～たほうがいい, でしょう, かもしれません | Lesson 33: imperative and prohibitive forms | Lesson 34: ～とおりに, ～たあとで
# Kanji
N4 kanji: reading (151 to 200) | N4 kanji: writing (151 to 200)
# Reading and writing
Unseen passages | Guided paragraph (400 characters) | Translation, both ways
`);

/* ================= Arts and sports ================= */
S('cbpe','Physical Education','PE','体育','#43a047','2027-02-18','Arts & Sports',`
# Management of Sporting Events
Planning, organising, staffing, directing, controlling | Committees before, during and after an event | Knock-out fixtures: byes and seeding | League fixtures: staircase, cyclic, tabular | Combination tournaments | Intramural and extramural tournaments | Community sports programmes
# Children and Women in Sports
WHO exercise guidelines by age group | Postural deformities and corrective measures | Women's participation: physical, psychological and social benefits | Menarche and menstrual dysfunction | Female athlete triad
# Yoga as Preventive Measure for Lifestyle Disease
Obesity: asanas and pranayama | Diabetes | Asthma | Hypertension | Back pain and arthritis
# Physical Education and Sports for CWSN
Special Olympics, Paralympics, Deaflympics | Classification and divisioning | Inclusion in sports | Advantages of physical activity | Making activities accessible
# Sports and Nutrition
Balanced diet and nutrition | Macro and micro nutrients | Nutritive and non-nutritive components | Eating for weight control; food myths | Diet before, during and after competition
# Test and Measurement in Sports
SAI Khelo India fitness test | Harvard step test | Basal metabolic rate | Rikli and Jones senior citizen fitness test | Johnsen-Methney test of motor educability
# Physiology and Injuries in Sport
Physiological factors behind fitness | Effects of exercise on muscles | Effects on heart and lungs | Changes due to ageing | Sports injuries: types, causes, prevention, first aid
# Biomechanics and Sports
Newton's laws of motion | Levers | Equilibrium and centre of gravity | Friction | Projectiles
# Psychology and Sports
Personality: Jung and the Big Five | Motivation | Exercise adherence | Aggression in sports | Self-esteem, mental imagery, self-talk, goal setting
# Training in Sports
Talent identification and development | Micro, meso and macro cycles | Developing strength, endurance and speed | Developing flexibility and coordination | Circuit training
# Practical exam
Physical fitness test | Skill in one game or sport | Yogic practices | Record file and viva
`);
const ART=`
# Rajasthani School
Origin and features | Maru-Ragini (Sahibdin) | Chaugan Players (Dana) | Krishna on Swing (Nuruddin) | Radha, Bani-Thani (Nihal Chand) | Bharat Meets Rama at Chitrakuta (Guman)
# Pahari School
Origin and features | Krishna with Gopis | Nand, Yashoda and Krishna with Kinsmen Going to Vrindavana (Nainsukh)
# Mughal School
Origin and features | Krishna Lifting Mount Govardhan (Miskin) | Falcon on a Bird-Rest (Ustad Mansoor) | Kabir and Raidas (Ustad Faquirullah Khan) | Marriage Procession of Dara Shukoh (Haji Madni)
# Deccan School
Origin and features | Hazrat Nizamuddin Auliya and Amir Khusro (Hyderabad) | Chand Bibi Playing Polo (Golconda)
# National Flag and the Bengal School
Indian national flag: forms and colours | Role of artists in the freedom movement | Journey's End (Abanindranath Tagore) | Shiv and Sati (Nandalal Bose) | Radhika (M. A. R. Chughtai) | Meghdoot (Ram Gopal Vijaivargiya)
# Modern Indian Art: paintings
Rama Vanquishing the Pride of the Ocean (Raja Ravi Varma) | Mother and Child (Jamini Roy) | Haldi Grinders (Amrita Sher-Gil) | Mother Teresa (M. F. Husain)
# Modern Indian Art: graphic prints
Children (Somnath Hore) | Devi (Jyoti Bhatt) | Of Walls (Anupam Sud) | Man, Woman and Tree (K. Laxma Goud)
# Modern Indian Art: sculptures
Triumph of Labour (D. P. Roy Chowdhury) | Santhal Family (Ramkinkar Baij) | Cries Unheard (Amarnath Sehgal) | Ganesha (P. V. Janakiram)
# Practical exam
`;
S('cbart','Painting','PT','絵画','#f06292','2027-02-24','Arts & Sports',ART+`Still life: nature and object study | Painting composition | Portfolio`);
S('cbgraphics','Graphics','GR','版画','#ba68c8','2027-02-24','Arts & Sports',ART+`One print: serigraphy, lithography, or etching and engraving | Rough layouts | Portfolio`);
S('cbsculpture','Sculpture','SC','彫刻','#a1887f','2027-02-24','Arts & Sports',ART+`Modelling in relief | Modelling in the round | Portfolio`);
S('cbcommart','Applied Art (Commercial Art)','CO','商業美術','#ff8a65','2027-02-24','Arts & Sports',ART+`Illustration | Poster | Portfolio`);
S('cbmusich','Hindustani Music (Vocal)','HV','声楽','#9c27b0','2027-03-15','Arts & Sports',`
# Terms
Alankar, Kan, Meend, Khatka, Murki, Gamak | Gram and Murchhana | Alap and Tana
# Time Theory of Ragas
Historical development
# Texts and musicians
Sangeet Ratnakar | Sangeet Parijat | Faiyaz Khan | Bade Ghulam Ali Khan | Krishna Rao Shankar Pandit
# Talas and Tanpura
Jhaptala | Rupak | Dhamar | Notation in Thah, Dugun, Tigun and Chaugun | Tuning the Tanpura
# Ragas
Bhairav | Bageshri | Malkauns | Recognising ragas from phrases | Notation of compositions
# Practical exam
Vilambit Khayal | Drut Khayal | One Tarana and one Dhamar | Reciting thekas with hand beats | Tuning the Tanpura | Practical file
`);
S('cbmusichm','Hindustani Music (Melodic Instruments)','HM','器楽','#7e57c2','2027-03-15','Arts & Sports',`
# Terms
Gram, Murchhana, Alankar, Alap, Tana | Gamak, Meend, Kan | Krintan, Zamzama, Ghaseet, Sut
# Time Theory of Ragas
Historical development
# Texts and musicians
Sangeet Ratnakar | Sangeet Parijat | Inayat Khan | Mushtaq Ali Khan | Alauddin Khan
# Talas and tuning
Jhaptala | Rupak | Notation in Thah, Dugun, Tigun and Chaugun | Tuning your instrument
# Ragas
Bhairav | Bageshri | Malkauns | Recognising ragas from phrases | Notation of compositions
# Practical exam
Razakhani gat | Masitkhani gat | Alap, jor and jhala | Composition in Ektala or Jhaptala | Reciting thekas with hand beats | Tuning | Practical file
`);
S('cbmusichp','Hindustani Music (Percussion)','HP','打楽器','#5e35b1','2027-03-15','Arts & Sports',`
# Terms and comparisons
Uthan | Chautala and Ektala compared | Jhaptala and Sultala compared
# Layakari and gharanas
Layakari and its varieties | Gharanas of Tabla or Pakhawaj
# History
History of Tabla
# Musicians
Pandit Kishan Maharaj | Ustad Zakir Hussain | Raja Chatrapati Singh | Guru Purushotam Das
# Talas
Teentala or Adi Tala | Rupak or Tevra | Writing notation | Recognising talas from thekas
# Practical exam
Solo performance (10 to 15 minutes) | Kaydas, Rela, Tukras, Chakradars and Tihais | Reciting talas with hand beats | Laggis in Dadra | Accompanying folk and classical vocal music | Tuning | Practical file
`);
S('cbmusicc','Carnatic Music (Vocal)','CV','南印声楽','#8e24aa','2027-03-01','Arts & Sports',`
# Lakshana granthas
Sangita Saramrita | Sangita Sampradaya Pradarsini | Svaramelakalanidhi | Raga Vibodha | Brihaddesi
# Composers
Annamacharya | Kshetrajna | Swati Tirunal | Gopalakrishna Bharati | Maha Vaidyanatha Iyer | Patnam Subramania Iyer | Ramnad Srinivasa Iyengar | Mysore Vasudevachar
# Musical forms
Kriti, Padam, Javali, Tiruppugazh, Ragamalika | Manodharma Sangita
# Definitions
Janaka and Janya ragas; Bhashanga, Upanga, Varja and Vakra | Arudi, Eduppu, Prabandham | Grama, Murchana, Jati
# Ragas and notation
Lakshanas of the prescribed ragas | Kirtanas in notation
# Instruments
Concert instruments: construction and playing | Classification of instruments
# Practical exam
Ata tala varnam in two speeds | Alapana of the prescribed ragas | Kritis, padams, javalis, tillanas and ragamalikas | Niraval and kalpana svaras | Pallavi | Tuning the tambura
# Project
Concert reports (4 to 10)
`);
S('cbmusiccm','Carnatic Music (Melodic Instruments)','CI','南印器楽','#6a1b9a','2027-03-01','Arts & Sports',`
# Lakshana granthas
Sangita Saramrita | Sangita Sampradaya Pradarsini | Svaramelakalanidhi | Raga Vibodha | Brihaddesi
# Composers and musicians
Annamacharya, Swati Tirunal, Kshetrajna | Maha Vaidyanatha Iyer, Patnam Subramania Iyer | Ramnad Srinivasa Iyengar, Mysore Vasudevachar | Mysore Doraiswamy Iyengar, Dwaram Venkataswamy Naidu, Karaikudi Brothers
# Musical forms
Kriti, Tiruppugazh, Javali | Manodharma Sangita
# Definitions
Janaka and Janya ragas; Bhashanga, Upanga, Varja and Vakra | Arudi, Eduppu, Jati, Grama, Murchana
# Ragas and notation
Prescribed ragas in brief | Kirtanas in notation
# Instruments
Your instrument: construction, playing and history | Classification of instruments
# Practical exam
Ata tala varnam in two speeds | Alapana of the prescribed ragas | One composition in each raga | Kalpana swaras in two speeds | Pallavi
# Project
Concert reports (4 to 10)
`);
S('cbmusiccp','Carnatic Music (Percussion)','CP','南印打楽器','#4a148c','2027-03-01','Arts & Sports',`
# Lakshana granthas
Chaturdandi Prakashika | Sangita Ratnakara | Raga Vibodha | Svaramelakalanidhi
# Musicians
Needamangalam Meenakshi Sundaram Pillai | Tanjore Vaidyanatha Iyer | Palghat Mani Iyer | Umayalpuram Kothandarama Iyer | Palani Subramania Pillai | Vilvadri Iyer
# Musical forms
Pallavi, Sollukattu, Tillana | Padam, Javali
# Definitions and terms
Arudi, Eduppu, Gati-bheda, Anuloma, Pratiloma, Tisram, Trikalam | Theka, Shadangas, Talas | Vilamba, Madhya, Druta, Atitam, Anagatam, Kalapramanam | Pharan, Gumki, Konnakkol, Choru, Varu, Toppi
# Instruments
Classification of percussion instruments | Brief history of your instrument | Morsing, Tabla, Chenda, Edakka, Gettu Vadyam
# Practical exam
Mohra and Korvai | Accompanying | Types and uses of Gumki | Tani Avartanam in Misra and Khanda Chapu
# Project
Concert reports (4 to 10)
`);
S('cbkathak','Kathak Dance','KA','カタック','#e91e63','2027-03-24','Arts & Sports',`
# History and gharanas
Brief history of Indian dance; Kathak's place | Lucknow, Jaipur and Banaras gharanas
# Abhinaya and rasa
Angika, vachika, aharya and satvika | Nine rasas
# Terms
Sangeet, tal, laya, angahara, bhramari | Lokadharmi, natyadharmi, rasa, bhava | Vandana, Tihaayi, Aamad, Toda, Tukra, Paran, Chakradar | Gatnikas and Gatbhaav
# Tala and notation
Theka of Dadra, Kaharwa and Rupak | Tali, Khali, Sam, Tihaayi | Notation of a Tukra or Toda and a Paran
# Costume
Traditional costumes and makeup
# Practical exam
Tatkar in Teen taal and Jhap taal | Vandana, Thaat, Aamad | Tukda, Tihaayi, Gatnikas, Gatbhaav | Nritta and abhinaya improvisation | Parhant
`);
S('cbbharat','Bharatanatyam Dance','BH','バラタナティヤム','#d81b60','2027-02-17','Arts & Sports',`
# Life histories
Rukmini Devi Arundale | Balasaraswati | Meenakshisundaram Pillai | Tanjore Quartet
# Abhinaya Darpana
Contents | Nritta, Nritya, Natya | Seven Tandavas; Lasya | Lokadharmi and Natyadharmi
# Movement and expression
Sthana, Chari, Mandala, Bhramari, Utplavana | Four kinds of abhinaya | Nine rasas
# Music and terms
Sangeeta; seven talas; three layas | Technical terms: araimandi to arangetram | Costumes and makeup
# Practical exam
Adavus revision; syllables in Rupaka and Triputa | Jatiswaram | Padam or Keertanam | Tillana | Hasta viniyoga | Basic Carnatic music
`);
S('cbkuchipudi','Kuchipudi Dance','KU','クチプディ','#c2185b','2027-02-17','Arts & Sports',`
# History and exponents
Brief history; other regional dance forms | Life histories of chief exponents
# Concepts
Nritta, Nritya, Natya | Tandava, Lasya, Lokadharmi, Natyadharmi | Chaturvidha Abhinaya; Mukhaja Abhinaya | Sanchari Bhava and Sattvika Bhava
# Compositions
Types and formats in Kuchipudi | Rangapuja, Shabdam, Ashtapadi | Bhaama Kalaapam and Golla Kalaapam
# Practical exam
Sabdam | Swarapallavi and padam | Kshetrayya padam and Ashtapadi | Tarangam | Extract from Bhaama Kalaapam | Aditala Jathi with Teermanam
`);
S('cbodissi','Odissi Dance','OI','オディッシー','#ad1457','2027-02-17','Arts & Sports',`
# Chhau and folk dances
Mayurbhanj, Seraikella and Purulia Chhau | Folk dances of Odisha
# Gurus
Pankaj Charan Das | Kelucharan Mohapatra | Deba Prasad Das
# Texts
Natya Shastra | Abhinaya Darpana | Abhinaya Chandrika
# Concepts
Abhinaya: four aspects | Nine rasas | Aharya and music of Odissi | Nritta, Nritya, Natya; Tandava and Lasya | Matra, Laya, Taal, Avartana, Vibhaga
# Practical exam
One Pallavi: demonstration, ukutas, raga and taal | Paad bhedas and bhramaris | Pataka hasta viniyoga
`);
S('cbmanipuri','Manipuri Dance','MD','マニプリ','#880e4f','2027-02-17','Arts & Sports',`
# Exponents and texts
Life histories of chief exponents | Contents of the Abhinaya Darpana
# Concepts
Nritta, Nritya, Natya; Tandava and Lasya; Loka and Natya Dharmi | Abhinaya: four aspects | Tala and Laya | Sthayi and Sanchari Bhava
# Terms and costume
Chali, Bhangi, Longlei, Uplei | Choloms; Sankirtan; kinds of Raas | Talas Rajmel, Menkup and Tanchap | Potloi, Krishna's costume and makeup
# Practical exam
Pung and Kartal Choloms | Bhangi Parengs and Jagois | Abhisar and Nartan items | Background of Sankirtan and the Raas | Jagoi gurus; stories
`);
S('cbkathakali','Kathakali Dance','KL','カタカリ','#b71c1c','2027-02-17','Arts & Sports',`
# Masters and texts
Life histories of the great masters | Hastha Lakshana Deepika and Natyashastra
# Concepts
Nritta, Nritya, Natya; Tandava, Lasya | Anga, Upanga, Prathyanga | Hasta, Mukhaja and Netra abhinaya | Sangeeta, Tala, Laya | Rasa and Bhava
# Terms
Mutiyettu, Theyyam, Kootiyattam, Ramanattam, Krishnattam, Ottanthullal | Kinds of Hastas | Kalasam, Ilakiyattam, Cholliyattam | Keli, Todayam, Purappadu, Melapada, Dhanaasi | Pachcha, Kathi, Thaadi, Kari, Minukku
# Music and costume
Notation of talas | Kathakali music: vocal and percussion | Costumes and makeup
# Practical exam
Purappadu | Kalaasams in different talams | Thiranokku | Eight types of Ilakiyattam | Padams from the plays
`);
S('cbncc','National Cadet Corps (NCC)','NC','士官候補','#827717','2027-02-22','Arts & Sports',`
# National Integration and Awareness
National interests, objectives, threats and opportunities | Problems and challenges of national integration
# Drill
Drill with arms | Ceremonial drill: guard mounting
# Weapon Training
Positions, holding and aiming | Range and safety precautions | Theory of group and snap shooting
# Personality Development and Leadership
Self-awareness; interpersonal relationships | Communication skills: group discussions and lectures | Time management | Interview and social skills
# Disaster Management
Fire service and fire fighting | Help during floods, cyclones, earthquakes and accidents
# Social Awareness and Community Development
Role of NGOs | Drug abuse and trafficking; corruption | Social evils
# Health and Hygiene
Personal and food hygiene | First aid in medical emergencies | Wounds and fractures
# Adventure and Environment
Parasailing | Waste management | Control of water, air, noise and soil pollution
# Your wing: Army, Navy or Air Force
Organisation and modes of entry | Map reading or navigation | Field craft, seamanship or airmanship | Weapons, ships or aircraft of your wing | Wars, campaigns and heroes | Communication
# Practical exam
Drill practice | Record and viva
`);

/* ================= Skill subjects ================= */
const SKILL=`
# Employability Skills
Communication skills: active listening and writing | Self-management: motivation, personality types | ICT skills: spreadsheets and presentations | Entrepreneurial skills: barriers and competencies | Green skills: green jobs
`;
S('cbai','Artificial Intelligence','AI','人工知能','#26c6da','2027-03-20','Skill subjects',`
# Python Programming
NumPy recap | Pandas recap | CSV files and DataFrames | Handling missing values | Linear regression (advanced learners)
# Data Science Methodology
Steps of the methodology | Model validation techniques | MSE and RMSE | Precision, recall, F1 score and accuracy | Evaluating a model in Python
# Making Machines See
How machines see | Working and process of computer vision | Applications | Challenges and future
# Orange Data Mining Tool
What data mining is | Getting started; components and widgets | Classification and evaluation | Computer vision and NLP with Orange
# Big Data and Data Analytics
Introduction and types of big data | Advantages, disadvantages and characteristics | Big data analytics and how it works | Mining data streams; future
# Understanding Neural Networks
Parts and components | Working of a neural network | Types | Future and impact on society | TensorFlow activities
# Generative AI
Introduction and working | Generative and discriminative models | Applications | Large language models | Ethics and social implications
# Data Storytelling
Elements of a story | Why data storytelling is powerful | Freytag's pyramid | Types of data and visualisations | Steps and ethics
`+SKILL+`
# Practical work and capstone project
Practical file: Python, Orange and data story | Capstone project | Documentation and video | Viva preparation
`);
S('cbit','Information Technology','IT','情報技術','#0288d1','2027-03-31','Skill subjects',`
# Database Concepts (RDBMS tool)
Basics of RDBMS | Creating and opening a database | Creating and filling tables | Changing content and structure of tables | Ordering and grouping | Working with several tables
# Operating Web Based Applications
Online reservation systems | E-governance | Online shopping and bill payment | Online tutorials and tests | Project management; case studies
# Java: basics
Introduction to Java; object oriented programming | Language elements | Operators | Control flow | Arrays
# Java: classes and beyond
Class design | Exception handling | Assertions | Threads | Wrapper classes | String manipulation
# Work Integrated Learning
Identification of work areas | Work experience
`+SKILL+`
# Practical work and project
15 Java programs | 15 MySQL queries | Project in NetBeans | Viva preparation
`);
S('cbwebapp','Web Application','WA','ウェブ制作','#00897b','2027-04-09','Skill subjects',`
# Emerging Trends
Internet of Things | Operating systems | Cloud and edge computing | AI and machine learning | Digital marketing | Social media etiquette
# JavaScript: functions, objects and strings
Functions | Objects | String methods
# JavaScript: arrays, maths and events
Array methods | Math methods | Event handling
# Graphic Designing: Canva and Adobe Express
Elements and principles of design | Canva: posters and presentations | Canva: video and audio editing; AI features | Adobe Express
# Cyber Safety and Security
Digital footprints | Data privacy and security | Intellectual property: plagiarism, copyright, trademarks, patents | Types of cybercrime | Cyber laws in India
`+SKILL+`
# Practical work and project
JavaScript programs | Video in Canva or Adobe Express | Project on cyber security | Practical file and viva
`);
S('cbmarketing','Marketing','MK','販売戦略','#f57c00','2027-03-18','Skill subjects',`
# Product
Product life cycle | Packaging
# Price Decision
Objectives of pricing | Differential pricing | Skimming pricing
# Place Decision: Channels of Distribution
Functions of channels of distribution
# Promotion
Methods of promotion: advantages and disadvantages | Modes of advertisement and their limitations
# Emerging Trends in Marketing
Service marketing: types and quality | Online marketing | Social media marketing
`+SKILL+`
# Practical work and project
Practical file | Project | Viva preparation
`);
S('cbbanking','Banking','BK','銀行','#1565c0','2027-03-22','Skill subjects',`
# Ancillary Services of Banks
Safe custody and lockers | Remittances: RTGS, NEFT and drafts | Bank guarantees and letters of credit | Selling insurance and mutual funds | Cards, brokerage and demat services
# Innovations in Banking Technology
Bank computerisation; core banking | Online, mobile and internet banking | ATMs
# Organisation of a Bank Branch
Branch setup and strong room | Front office and back office | Security arrangements | Clearing houses
# Basics of Business Mathematics
Simple and compound interest | Fixed and floating rates | EMI calculation | Interest on savings accounts | Maturity dates of bills of exchange
# RBI Regulations on Banks
Functions of the RBI | Monetary policy instruments | CRR and SLR | Bank, repo, reverse repo and base rate
# Final Accounts of Banking Companies
Profit and loss account and balance sheet | Vouchers and general ledger | Expenditure, liabilities and capital | Bills for collection
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbfmm','Financial Markets Management','FM','金融市場','#2e7d32','2027-03-29','Skill subjects',`
# Indian Securities Market and Trading Membership
Market segments and key indicators | Products, participants and reforms | Stock brokers and NSE membership rules | Broker-client relations; investor grievance
# Trading
NEAT screen and market types | Market phases; log on | Order management | Internet broking, co-location and wireless trading
# Clearing, Settlement and Legal Framework
Clearing and settlement process | Risk management: margins and circuit breakers | SEBI regulations: intermediaries, insider trading, unfair practices | Depositories Act 1996
# Financial Statement Analysis
Simple and compound interest; time value of money | Analysing a company | Liquidity, leverage and profitability ratios
# Introduction to Derivatives
Types and history | Participants and economic functions | Interest rates and stock indices
# Futures and Options
Forwards and futures; payoffs | Pricing futures; beta | Hedging, speculation and arbitrage | Option terminology and payoffs | Bull spread and bear spread
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbtax','Taxation','TX','税務','#6d4c41','2027-04-06','Skill subjects',`
# Deductions from Gross Total Income
Basic rules | Deductions for payments: sections 80C to 80GGC | Deductions for incomes: sections 80-IA to 80U
# Tax Liability of an Individual
Rules for computing tax | Practical problems
# TDS and Advance Payment of Tax
Tax deducted at source: provisions and returns | Lower or no deduction; duties, rights and defaults | Advance tax and presumptive taxation
# Goods and Services Tax
Direct and indirect taxes before GST | Meaning, objectives and features | Dual GST and IGST | GST returns
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbcost','Cost Accounting','CT','原価計算','#5d4037','2027-02-17','Skill subjects',`
# Single or Output Costing
Basics | Components of cost; stock and scrap | Cost sheet | Production account
# Job and Batch Costing
Introduction to job costing | Procedure | Batch costing; economic batch quantity
# Contract Costing
Introduction | Specific aspects | Profit or loss on contracts
# Process Costing
Meaning | Procedure; normal and abnormal wastage | By-products and joint products
# Operating or Service Costing
Basics | Transport costing | Power house and canteen costing
# Reconciliation of Cost and Financial Accounts
Meaning, need and causes of disagreement | Reconciliation statement and memorandum account
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbinsurance','Insurance','IN','保険','#0097a7','2027-03-01','Skill subjects',`
# General Insurance
Meaning, importance and types | GIC, its subsidiaries and private companies | Insurable interest, indemnity, subrogation, good faith
# Fire Insurance
Types of policies and clauses | Average clause | Taking a policy and settling claims
# Marine Insurance
Cargo, hull and freight | Types of policies and clauses | Marine losses
# Motor Vehicle Insurance
Types of policies and risks covered | Getting a policy | Settlement of claims; no-fault liability
# Medi-claim and Accident Insurance
Conditions and benefits | Procedure for claims
# Burglary and Theft Insurance
Need and exclusions | Information and procedure | Recovering claims
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbretail','Retail','RT','小売','#ff5722','2027-04-09','Skill subjects',`
# Display of Products and Customer Needs
Product displays; finding customer needs | Sale and delivery | Store maintenance and communication | Duties of a sales supervisor
# Non-store Retailing
E-retailing | E-marketing | Telemarketing | Internet business
# Retail Point of Sale
Components | Process | POS marketing
# Billing and Accounting
Billing procedure | Fundamentals of accounting | Journal, ledger and subsidiary books | Trading account, profit and loss account, balance sheet
# Inventory Handling
Basics | Process
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbtourism','Tourism','TO','観光','#00acc1','2027-03-08','Skill subjects',`
# Travel and Tour Operations Business
Evolution of the travel business | Travel agencies and tour operators: types and structure | How they differ | Market trends | Horizontal and vertical integration
# Operations of a Travel Agency
Origins: Cox & Kings, Thomas Cook | Operations and profit | Organisation and commissions | Travel agencies in the 21st century
# Transport Network
Tourism and transport | Air | Rail | Road | Shipping and cruises
# Itinerary Planning
Meaning, features and importance | Types and procedure | Package tours
# Tour Packaging and Programming
Classification and components | Tailor-made and group tours | Tour design | Brochure design | Tour programming
# Package Tour Costing
Types of cost | Cost sheet | Components of tour cost | Pricing and strategies
# Government and Professional Bodies
Rules and approval procedure | Department of Tourism schemes | Roles of professional bodies
# Global Distribution System
Definition and evolution | Amadeus, Galileo, Sabre and Worldspan | Fares, schedules and availability
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbmassmedia','Mass Media Studies','MM','メディア','#ff5252','2027-02-20','Skill subjects',`
# Advertising a Product
Concept and process | Functions of advertising | Types: print, out-of-home, broadcast, in-film, games | Forms: product, institutional, social service, comparative
# The Production Process
Film | Television | Print | Radio | Internet
# New Media
Convergence; earlier models of communication | How the internet changed the paradigm | Social and political implications | Emerging trends
# Creative Contributions of Key People
Film | Television | Print | Radio | Internet
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbfashion','Fashion Studies','FS','ファッション','#d81b60','2027-02-22','Skill subjects',`
# History of Fashion
Sources; factors affecting clothing | Draped costume in ancient civilisations | Industrial Revolution and India | 20th-century Indian fashion; films
# Basic Pattern Development
Terms, symbols and tools | Measuring; sizes | Elements of fit | Basic bodice, sleeveless bodice and necklines | Dart manipulation | Skirts and collars
# Elements of Fashion
Haute couture to mass production; fashion capitals | Menswear | Women's wear | Children's wear | Trims
# Basics of Garment Making
Fabric types; linings and interfacing | Cutting preliminaries | Plackets | Necklines and bias strips
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbyoga','Yoga','YO','ヨガ','#7cb342','2027-03-04','Skill subjects',`
# Yoga and Yogic Practices
Shatkarma | Yogasana: principles and benefits | Pranayama and Dhyana | Careers in yoga
# Yoga Texts
Aahara in yogic texts | Hatha Yoga for health | Mental well-being in Patanjali Yoga | Bahiranga and Antaranga Yoga | Healthy living in the Bhagavad Gita
# Yoga for Health Promotion
First aid and CPR | Managing stress | Preventing common diseases | Yoga and personality development
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbfoodprod','Food Production','FP','調理','#ef6c00','2027-03-06','Skill subjects',`
# Indian Regional Cookery
Factors affecting eating habits | Cuisine of the four zones | Popular dishes
# Indian Snacks and Gravies
Snacks by region | Classification of gravies | Ingredients and pastes
# Indian Sweets
Sweets by region | Sugar cookery
# Presentation of Indian Meals
Balanced diet and accompaniments | Traditional and modern presentation
# Fast Food
Definition and features | Flow of work; convenience foods | Subs, burgers, pizzas, wraps, Chinese
# Introduction to Baking
Basic ingredients | Cookies
# Menu Planning
Types of menu | Principles | Menus for occasions
# Food Costing
Elements of cost | Calculating cost | Calculating profit
# Food Safety
Causes of contamination; danger zone | Food-borne diseases | Garbage segregation and disposal
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbhealth','Health Care','HC','医療','#e53935','2027-03-06','Skill subjects',`
# Medical Records
Purpose of documentation | Principles | Contents and entries | Maintaining records
# Elderly Care and Child Care
Attitudes, myths and facts | Age-related changes; basic needs | Common problems of the elderly | Infants and children
# Bio Waste Management
Sources and disposal | Segregation and transport | Role of hospital staff; disinfection and sterilisation
# Operation Theatre
Zones and planning | Equipment and staff | Preparing a patient | Postoperative care
# Disaster Management and Emergency Response
Goals, cycle and phases | Emergency response team | Fire: classes, causes, extinguishing, prevention
# Self-management and Career Scope
Goal setting | Time management | Critical thinking | Stress management
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbmultimedia','Multi-Media','MU','映像制作','#5c6bc0','2027-04-07','Skill subjects',`
# 3D Production Pipeline
Storyboards, model sheets and animatics | Texturing and modelling | Lighting and rigging | Post-production
# Video and Sound Editing
Adobe Premiere: workspace, timeline and clips | Adobe Soundbooth | Multitrack sound editing and export
# Animation in Autodesk Maya
Timeline, workspace and auto keying | Frames, keyframes and tweening | Graph Editor | Bouncing ball: squash and stretch, ease in and out
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbtypo','Typography and Computer Application','TY','文書処理','#607d8b','2027-03-12','Skill subjects',`
# Correspondence
Business letters: indented, block, semi-block | Memorandum, office order, D.O. letter, office note
# Manuscript
Meaning | Proof correction signs | Preparing a fair copy
# Excel
Basics and editing | Formatting | Formulas and functions | Charts
# PowerPoint
Views and slides | Objects and animation | Slide show options
# Internet and Email
Search engines | E-commerce and e-business | Using email; signatures and labels
# Computer Virus
Definition and classification | Effects | Protection and antivirus software
`+SKILL+`
# Practical work
Typing practice | Practical file and viva
`);
S('cbgeospatial','Geospatial Technology','GT','地理空間','#00695c','2027-03-01','Skill subjects',`
# Remote Sensing
Electromagnetic spectrum; stages | Spectral signatures and resolution | Digital image processing | Visual interpretation; aerial photos | Hyperspectral, thermal and microwave
# Geographic Information System
Spatial and non-spatial data; data structure | Data input and editing | Linking attributes | Query, overlay, merge, buffer, TIN | Projections and coordinate systems | Digital cartography
# Global Positioning System
Introduction, history and segments | Accuracy and errors | Types of GPS; navigation systems | Uses and limitations
# Trends in Geospatial Technology
Remote sensing | Web, enterprise, mobile and 3D GIS | GPS
# Applications
Watershed and flood studies | Health and utility studies | Security and defence | Urban studies and disaster relief
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbagri','Agriculture','AG','農業','#689f38','2027-03-29','Skill subjects',`
# Advanced Crop Production
Food production and nutritional security | Soil fertility and plant nutrients | Deficiency symptoms | Soil sampling; pH and organic carbon | Manures, fertilisers, INM | Irrigation methods | Pests and diseases, IPM
# Organic Farming
Concept, history and importance | Current status | Products, schemes and kitchen gardening
# Post-harvest Management
Fruits, vegetables, flowers, cereals, pulses, oilseeds | Government schemes
# Food Processing and Value Addition
Principles and methods | Value-added products | Packaging, quality and marketing | Flower products | Safe food and regulations
# Subsidiary Enterprises
Importance | Mushrooms | Beekeeping | Landscaping and lawns | Bio-pesticides, compost, vermicompost | Nurseries and marketing saplings
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbecce','Early Childhood Care and Education','ED','幼児教育','#fb8c00','2027-02-26','Skill subjects',`
# Foundations of Child Development (3 to 6 years)
Play, learning and development | Needs of the child | Sensory, physical and motor milestones | Cognitive development | Language development | Socio-emotional development
# Key Theorists and Pioneers
Froebel and Montessori | Gandhi and Tagore | Aurobindo | Vygotsky | Malaguzzi and Reggio Emilia | Gijubhai Badheka and Tarabai Modak
# Activities for Holistic Development
Early language and literacy | Cognition and early numeracy | The world around us | Art and aesthetics | Inclusive learning
# Social-emotional Competence
Making rational conclusions | Empathy and respect | Managing self
# Inside-outside Learning Environment
Arranging space | Designing a safe environment | A day in the preschool centre
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);
S('cbpat','Physical Activity Trainer','TR','運動指導','#26a69a','2027-03-17','Skill subjects',`
# Physical Education and the Sports Sector
Job profiles and careers | Physical activity, games, sports and recreation | Life skills in sports
# Assessment of Students
Meaning, types, factors and tools | Qualitative and quantitative assessment | Teaching process and evaluation plan | Parent-teacher meetings
# Emergency Management
Emergency response; heat stroke, asthma, cardiac arrest, CPR | First aid: DRABC and R.I.C.E. | Area inspection; first responder; emergency plan
# Health and Hygiene in the Play Area
Hygiene rules | Inspecting facilities and kits
`+SKILL+`
# Practical work
Practical file | Viva preparation
`);

window.SYL=window.SYL.concat(out);
})();
