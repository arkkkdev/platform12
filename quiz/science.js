/* Platform 12: quiz battle questions, sciences. See the notes at the top of battle.js.
   One question a line: question | right answer | wrong | wrong | wrong. The choices are shuffled when shown.
   A question is known by its line number, so only ADD LINES AT THE END of a subject. Correcting a line in place is fine; never reorder or delete one. */
Object.assign(window.P12Quiz=window.P12Quiz||{},{
physics:String.raw`
What is the SI unit of electric flux?|N m² C⁻¹|N C⁻¹|C m⁻²|V m⁻¹
The field of a short dipole at a distance r falls off as|1/r³|1/r²|1/r|1/r⁴
What is the electric field inside a charged conductor at rest?|Zero|Equal to the surface field|Infinite|Half the surface field
On an equipotential surface, the work done in moving a charge is|Zero|Maximum|Negative|Equal to qE
Two 6 µF capacitors in series give|3 µF|12 µF|6 µF|36 µF
A dielectric slab fills a capacitor that stays connected to its battery. The charge on it|Increases|Decreases|Stays the same|Becomes zero
Energy stored in a capacitor is|½CV²|CV²|½C²V|2CV²
Drift velocity is proportional to the|Electric field|Square of the field|Area of the wire|Inverse of the field
A wire is stretched to twice its length. Its resistance becomes|4 times|2 times|Half|8 times
Kirchhoff's junction rule comes from conservation of|Charge|Energy|Momentum|Mass
Kirchhoff's loop rule comes from conservation of|Energy|Charge|Momentum|Mass
A balanced Wheatstone bridge has no current through the|Galvanometer|Battery|Four resistors|Whole circuit
A charge enters a uniform magnetic field at right angles to it. Its path is a|Circle|Straight line|Parabola|Helix
To turn a galvanometer into an ammeter, connect a|Low resistance in parallel|High resistance in series|Low resistance in series|High resistance in parallel
Two parallel wires carrying current in the same direction|Attract each other|Repel each other|Have no force between them|Rotate
Diamagnetic materials have a susceptibility that is|Small and negative|Small and positive|Large and positive|Exactly zero
Lenz's law follows from conservation of|Energy|Charge|Momentum|Mass
The SI unit of self-inductance is the|Henry|Tesla|Weber|Farad
In a purely capacitive AC circuit, the current|Leads the voltage by 90°|Lags the voltage by 90°|Is in phase with the voltage|Leads the voltage by 45°
At resonance, the impedance of a series LCR circuit is|Equal to R|Zero|Infinite|Equal to ωL
A transformer works on|Mutual induction|Self induction only|Electrostatic induction|The Hall effect
Which electromagnetic wave has the shortest wavelength?|Gamma rays|X-rays|Ultraviolet|Radio waves
Displacement current is caused by a changing|Electric field|Resistance|Temperature|Charge on a wire
Total internal reflection needs light going from|Denser to rarer medium|Rarer to denser medium|Vacuum to glass|Air to water
Two thin lenses of power +3 D and −1 D touch. Their total power is|+2 D|+4 D|−3 D|+1.5 D
In Young's experiment, moving the screen farther away makes the fringes|Wider|Narrower|Disappear at once|Change colour
In photoelectric emission, stopping potential depends on the light's|Frequency|Intensity|Speed|Beam width
The de Broglie wavelength of a particle of momentum p is|h/p|hp|p/h|h/p²
Hydrogen's ground state energy is|−13.6 eV|−3.4 eV|+13.6 eV|−1.51 eV
The Balmer series of hydrogen lies mainly in the|Visible region|Ultraviolet region|Infrared region|X-ray region
Nuclear density is|Almost the same for all nuclei|Greater for heavy nuclei|Greater for light nuclei|Zero at the centre
Silicon doped with phosphorus becomes|n-type|p-type|Intrinsic|An insulator
In forward bias, the depletion layer of a p-n junction|Gets thinner|Gets wider|Stays the same|Changes into metal
`,
chemistry:String.raw`
Which concentration unit does not change with temperature?|Molality|Molarity|Normality|Formality
A solution of two liquids that boils at a constant composition is an|Azeotrope|Isotope|Emulsion|Isomer
Raoult's law deals with a solution's|Vapour pressure|Colour|Density|Viscosity
The van't Hoff factor of fully dissociated K₂SO₄ is|3|2|4|1
Which colligative property is best for finding the molar mass of proteins?|Osmotic pressure|Boiling point elevation|Freezing point depression|Vapour pressure lowering
In a galvanic cell, oxidation happens at the|Anode|Cathode|Salt bridge|Voltmeter
One faraday is about|96,500 C|9,650 C|965,000 C|6.022 × 10²³ C
On dilution, the molar conductivity of an electrolyte|Increases|Decreases|Stays the same|Becomes zero
The electrolyte in a lead storage battery is|Sulphuric acid|Potassium hydroxide|Ammonium chloride|Nitric acid
The unit of the rate constant of a first order reaction is|s⁻¹|mol L⁻¹ s⁻¹|L mol⁻¹ s⁻¹|It has no unit
The half-life of a first order reaction is|0.693/k|k/0.693|[A]₀/2k|1/k[A]₀
A catalyst speeds up a reaction by lowering the|Activation energy|Enthalpy change|Temperature|Equilibrium constant
Transition metal compounds are often coloured because of|d-d transitions|s-p transitions|Nuclear decay|Their high density
Which ion is colourless in water?|Zn²⁺|Cu²⁺|Ni²⁺|Fe³⁺
The steady fall in size across the lanthanoids is called|Lanthanoid contraction|The inert pair effect|Shielding|Hybridisation
The oxidation state of Mn in KMnO₄ is|+7|+5|+6|+4
The coordination number of Co in [Co(en)₃]³⁺ is|6|3|4|2
Which of these is a bidentate ligand?|Ethylenediamine|Ammonia|Water|Chloride ion
The shape of [Ni(CO)₄] is|Tetrahedral|Square planar|Octahedral|Linear
SN2 reactions happen with|Inversion of configuration|Retention of configuration|Racemisation|No change in the carbon's bonds
SN1 reactions go fastest with|Tertiary alkyl halides|Primary alkyl halides|Methyl halides|Aryl halides
Reacting an alkyl halide with sodium in dry ether is the|Wurtz reaction|Sandmeyer reaction|Kolbe reaction|Cannizzaro reaction
Phenol is more acidic than ethanol because its phenoxide ion is|Stabilised by resonance|Larger in size|Insoluble in water|Positively charged
Lucas reagent is|Conc. HCl and anhydrous ZnCl₂|Conc. H₂SO₄ and HgSO₄|Ammoniacal AgNO₃|Alkaline CuSO₄
Which gives a silver mirror with Tollens' reagent?|Ethanal|Propanone|Ethanol|Diethyl ether
Aldehydes with no α-hydrogen undergo the|Cannizzaro reaction|Aldol condensation|Wurtz reaction|Hell-Volhard-Zelinsky reaction
The iodoform test is positive for|Ethanol|Methanol|Methanal|Benzaldehyde
Which test tells primary, secondary and tertiary amines apart?|Hinsberg test|Lucas test|Fehling's test|Baeyer's test
Aniline with NaNO₂ and HCl at 0 to 5 °C gives|Benzene diazonium chloride|Nitrobenzene|Phenol|Chlorobenzene
The bond joining amino acids in a protein is a|Peptide bond|Glycosidic bond|Phosphodiester bond|Hydrogen bond only
Which base is found in RNA but not in DNA?|Uracil|Thymine|Adenine|Guanine
Lack of vitamin C causes|Scurvy|Rickets|Beriberi|Night blindness
`,
maths:String.raw`
A relation that is reflexive, symmetric and transitive is called|An equivalence relation|A partial order|A bijection|An identity function
A function has an inverse only when it is|One-one and onto|One-one only|Onto only|Continuous
The principal value of sin⁻¹(½) is|π/6|π/3|π/4|5π/6
sin⁻¹x + cos⁻¹x equals|π/2|π|0|2π
The principal value range of tan⁻¹x is|(−π/2, π/2)|[0, π]|[−π/2, π/2]|(0, π)
If A is 2×3 and B is 3×4, then AB is|2×4|3×3|4×2|Not defined
A square matrix with Aᵀ = −A is called|Skew-symmetric|Symmetric|Orthogonal|Singular
(AB)⁻¹ equals|B⁻¹A⁻¹|A⁻¹B⁻¹|BA|(BA)⁻¹
A square matrix has no inverse when its determinant is|0|1|−1|2
If A is 3×3 and ∣A∣ = 4, then ∣2A∣ is|32|8|16|64
If two rows of a determinant are the same, its value is|0|1|−1|Twice as large
If ∣A∣ = 5 for a 3×3 matrix, ∣adj A∣ is|25|5|125|15
The derivative of tan x is|sec²x|cot x|sec x tan x|−cosec²x
The derivative of eˣ² is|2x eˣ²|eˣ²|x² eˣ²|2eˣ²
The derivative of log x is|1/x|x|eˣ|1/x²
The derivative of sin⁻¹x is|1/√(1−x²)|−1/√(1−x²)|1/(1+x²)|√(1−x²)
f(x) = ∣x∣ at x = 0 is|Continuous, not differentiable|Differentiable|Not continuous|Not defined
If f′(x) > 0 on an interval, f is|Increasing there|Decreasing there|Constant there|Concave there
f′(a) = 0 and f″(a) < 0 means f has at x = a a|Local maximum|Local minimum|Point of inflexion|Break
∫ 1/x dx equals|log∣x∣ + C|−1/x² + C|x + C|eˣ + C
∫ sec²x dx equals|tan x + C|sec x + C|cot x + C|2 sec x + C
∫ 1/(1+x²) dx equals|tan⁻¹x + C|sin⁻¹x + C|log(1+x²) + C|−1/x + C
∫ eˣ(f(x) + f′(x)) dx equals|eˣ f(x) + C|eˣ f′(x) + C|f(x) + C|eˣ + C
The value of ∫ sin x dx from 0 to π is|2|0|1|π
If f is odd, ∫ f(x) dx from −a to a is|0|2∫₀ᵃ f(x) dx|a|1
The order of d²y/dx² + (dy/dx)³ = 0 is|2|3|1|5
The integrating factor of dy/dx + Py = Q is|e^(∫P dx)|e^(∫Q dx)|∫P dx|P/Q
If A and B are independent, P(A∩B) is|P(A)·P(B)|P(A) + P(B)|0|P(A)/P(B)
P(A∣B) equals|P(A∩B)/P(B)|P(A∩B)/P(A)|P(A)·P(B)|P(A∪B)/P(B)
Two non-zero vectors have a·b = 0. They are|Perpendicular|Parallel|Equal|Collinear
∣a × b∣ gives the area of a|Parallelogram|Triangle|Circle|Cube
If l, m, n are direction cosines, l² + m² + n² is|1|0|3|l + m + n
In a linear programming problem, the best value is found at a|Corner point of the region|Centre of the region|Point outside the region|Random point
`,
applmaths:String.raw`
The derivative of the total cost function is called|Marginal cost|Average cost|Fixed cost|Total revenue
Revenue is equal to|Price × quantity|Price + quantity|Cost − profit|Price ÷ quantity
At the break-even point|Revenue equals cost|Profit is highest|Cost is zero|Revenue is zero
Profit is highest where marginal revenue equals|Marginal cost|Average cost|Fixed cost|Zero cost
The derivative of 5x² is|10x|5x|10x²|25x
∫ 3x² dx equals|x³ + C|6x + C|3x³ + C|x² + C
A matrix with the same number of rows and columns is|Square|Row|Column|Rectangular only
If A is 2×3, then Aᵀ is|3×2|2×3|2×2|3×3
The determinant of [2 1; 3 4] is|5|11|8|−5
The probability of a sure event is|1|0|½|100
Two dice are thrown. P(sum is 7) is|1/6|1/12|7/36|1/7
Mutually exclusive events have P(A∩B) equal to|0|1|P(A)·P(B)|P(A) + P(B)
In linear programming, the function to be made largest or smallest is the|Objective function|Constraint|Feasible region|Slack
The limits written as inequalities in linear programming are|Constraints|Objectives|Solutions|Vertices
A regular payment made at equal intervals is|An annuity|A bond|A premium|A dividend
A perpetuity is an annuity that|Never ends|Ends in one year|Is paid once|Has no interest
In simple index numbers, the base year index is taken as|100|0|1|1000
Laspeyres' price index uses the quantities of the|Base year|Current year|Average of all years|Next year
Fisher's index is the geometric mean of Laspeyres' and|Paasche's|Marshall's|Simple|Chain
Moving averages are used to find a series'|Trend|Median|Base year|Weights
`,
biology:String.raw`
The male gametophyte of a flowering plant is the|Pollen grain|Embryo sac|Ovule|Anther
Double fertilisation is found only in|Angiosperms|Gymnosperms|Ferns|Mosses
The endosperm of a typical flowering plant is|Triploid|Diploid|Haploid|Tetraploid
Transfer of pollen to another flower on the same plant is|Geitonogamy|Xenogamy|Autogamy|Cleistogamy
Human sperm are made in the|Seminiferous tubules|Epididymis|Prostate|Vas deferens
A surge of which hormone causes ovulation?|LH|Prolactin|Oxytocin|Relaxin
In humans, fertilisation usually happens in the|Fallopian tube|Uterus|Cervix|Ovary
Which hormone is tested for in a pregnancy test?|hCG|FSH|Insulin|Thyroxine
Mendel worked with|Garden peas|Fruit flies|Maize|Four o'clock plants
The F₂ phenotype ratio of a monohybrid cross is|3:1|1:2:1|9:3:3:1|1:1
Pink flowers in the F₁ of snapdragon show|Incomplete dominance|Codominance|Epistasis|Pleiotropy
AB blood group is an example of|Codominance|Incomplete dominance|Linkage|Mutation
A person with Down's syndrome has an extra chromosome|21|18|13|X
Turner's syndrome is shown as|45, X0|47, XXY|47, XYY|46, XX
Haemophilia is a disorder that is|X-linked recessive|X-linked dominant|Autosomal dominant|Y-linked
Who showed that DNA replication is semi-conservative?|Meselson and Stahl|Watson and Crick|Hershey and Chase|Griffith
Making RNA from a DNA template is called|Transcription|Translation|Replication|Transformation
The start codon is|AUG|UAA|UGA|UAG
In the lac operon, the inducer is|Lactose|Glucose|Tryptophan|Galactosidase
Darwin's finches are an example of|Adaptive radiation|Convergent evolution|Artificial selection|Genetic drift
Wings of a bird and wings of an insect are|Analogous|Homologous|Vestigial|Identical in origin
Malaria is caused by|Plasmodium|Entamoeba|Wuchereria|Salmonella
Antibodies are made by|B lymphocytes|Red blood cells|Platelets|Neutrophils
HIV mainly attacks|Helper T cells|Red blood cells|Platelets|Nerve cells
Penicillin was discovered by|Alexander Fleming|Louis Pasteur|Edward Jenner|Robert Koch
The large holes in Swiss cheese are made by a|Bacterium|Yeast|Virus|Alga
Enzymes that cut DNA at specific sites are|Restriction endonucleases|DNA ligases|Polymerases|Helicases
PCR is used to|Make many copies of DNA|Cut DNA|Join DNA|Read proteins
Bt cotton is protected against|Bollworms|Fungi|Viruses|Drought
A relationship where both species benefit is|Mutualism|Parasitism|Commensalism|Predation
The pyramid of energy is|Always upright|Always inverted|Sometimes inverted|Shaped like a spindle
Saving a species inside its natural home is|In situ conservation|Ex situ conservation|Cryopreservation|Captive breeding
`,
cs:String.raw`
By De Morgan's law, (A + B)′ equals|A′·B′|A′ + B′|A·B|(A·B)′
A + A′ equals|1|0|A|A′
Which gate is a universal gate?|NAND|AND|OR|XOR
XOR gives 1 when its two inputs are|Different|Both 1|Both 0|The same
A half adder adds|Two bits|Three bits|Two bytes|Four bits
The sum output of a half adder is|A XOR B|A AND B|A OR B|A NAND B
A full adder has how many inputs?|3|2|4|1
How many select lines does an 8-to-1 multiplexer need?|3|8|2|4
A decoder with 3 inputs has at most how many outputs?|8|3|6|16
In a Karnaugh map, neighbouring cells differ by|One variable|Two variables|Nothing|All variables
Which Java keyword makes a class inherit from another?|extends|implements|inherits|super
Which Java keyword makes a class use an interface?|implements|extends|interface|import
A Java class can extend how many classes directly?|One|Two|Any number|None
An abstract class in Java|Cannot be instantiated|Cannot have methods|Must be final|Cannot be extended
Same method name with different parameters in a class is|Overloading|Overriding|Inheritance|Encapsulation
Redefining a parent's method in the child class is|Overriding|Overloading|Casting|Boxing
What does "Java".length() return?|4|3|5|0
What does "PLATFORM".charAt(1) return?|L|P|A|PL
The wrapper class of int is|Integer|Int|Number|Double
Turning a double into an int with (int) is|Explicit casting|Autoboxing|Overloading|Implicit casting
A recursive method must have a|Base case|Loop|Static variable|Return type of int
A stack works in the order|Last in, first out|First in, first out|Random|Smallest first
A queue works in the order|First in, first out|Last in, first out|Largest first|Random
Adding an item to a stack is called|Push|Pop|Enqueue|Peek
The postfix form of A + B * C is|A B C * +|A B + C *|+ A * B C|A B * C +
Visiting left, root, right in a binary tree is|Inorder|Preorder|Postorder|Level order
Binary search on n sorted items takes|O(log n)|O(n)|O(n²)|O(1)
The worst case of bubble sort is|O(n²)|O(n)|O(log n)|O(n log n)
In a linked list, each node holds data and a|Link to the next node|Copy of the list|Fixed index|Sorted key
In Java, array indexes start from|0|1|−1|Any number
`,
biotech:String.raw`
The enzyme that joins pieces of DNA is|DNA ligase|Restriction enzyme|Helicase|Primase
Restriction enzymes come naturally from|Bacteria|Viruses|Humans|Plants
A small circular DNA used as a cloning vector is a|Plasmid|Ribosome|Histone|Nucleosome
Taq polymerase is useful in PCR because it|Survives high heat|Works without primers|Cuts DNA|Needs no DNA
The first step in a PCR cycle is|Denaturation|Annealing|Extension|Ligation
In gel electrophoresis, DNA moves towards the|Positive electrode|Negative electrode|Top of the gel|Loading wells
In a gel, the pieces that travel farthest are the|Smallest|Largest|Heaviest|Circular ones only
Moving DNA from a gel to a membrane is|Southern blotting|Western blotting|Northern blotting|Dot plotting
Western blotting detects|Proteins|DNA|RNA|Lipids
The ability of a plant cell to grow into a whole plant is|Totipotency|Plasticity|Senescence|Dormancy
A mass of unorganised plant cells in culture is a|Callus|Clone|Explant|Protoplast
A plant cell without its wall is a|Protoplast|Callus|Chloroplast|Plasmid
Which hormone pair controls root and shoot growth in culture?|Auxin and cytokinin|Insulin and glucagon|Ethylene and ABA|LH and FSH
BLAST is used to|Compare sequences|Cut DNA|Grow cells|Stain gels
GenBank is a database of|Nucleotide sequences|Drugs|Plant species names|Cell images
Reverse transcriptase makes|DNA from RNA|RNA from DNA|Protein from RNA|RNA from protein
A change of one base in DNA is a|Point mutation|Translocation|Deletion of a gene|Duplication
Golden Rice was made to supply|Provitamin A|Vitamin C|Iron only|Vitamin D
`,
evs:String.raw`
The gas most responsible for human-caused global warming is|Carbon dioxide|Oxygen|Argon|Nitrogen
The Montreal Protocol protects the|Ozone layer|Oceans|Tropical forests|Wetlands
The Kyoto Protocol is about|Greenhouse gases|Whaling|Nuclear waste|Trade in ivory
The Ramsar Convention protects|Wetlands|Deserts|Glaciers|Grasslands
CITES controls international trade in|Endangered species|Oil|Hazardous waste|Fertilisers
The largest population an area can support for long is its|Carrying capacity|Birth rate|Biotic potential|Niche
A rise in population with no limits follows a curve shaped like|J|S|U|L
A high BOD in water means it has|A lot of organic waste|No bacteria|Pure water|Too much oxygen
Acid rain is mainly caused by|SO₂ and NOₓ|CO₂ and CH₄|O₃ and CO|CFCs and N₂
Build-up of a toxin along a food chain is|Biomagnification|Eutrophication|Leaching|Succession
Too many nutrients in a lake lead to|Eutrophication|Desalination|Erosion|Ozone loss
Growing different crops in turn on the same land is|Crop rotation|Monoculture|Terracing|Fallowing
Which of these is a biofertiliser?|Rhizobium|Urea|DDT|Superphosphate
Chipko was a movement to protect|Forests|Rivers|Tigers|Farmland prices
The Brundtland Report defined|Sustainable development|Carbon trading|Biodiversity|Acid rain
Tax on polluters follows the principle of|Polluter pays|Free trade|Zero growth|Common property
Decibels are used to measure|Noise|Smoke|Radiation|Water hardness
The Bhopal disaster of 1984 released|Methyl isocyanate|Chlorine|Ammonia|Carbon monoxide
`,
elec:String.raw`
A step-up transformer raises the|Voltage|Power|Frequency|Resistance
Power is sent over long distances at high voltage to|Cut losses in the lines|Raise the frequency|Make it safer to touch|Increase the current
The part of a DC generator that turns AC into DC is the|Commutator|Yoke|Field coil|Shaft
Fleming's left-hand rule is used for|Motors|Generators|Transformers|Capacitors
Back EMF in a motor|Opposes the supply voltage|Adds to the supply voltage|Is always zero|Only appears when stopped
A fuse is connected in the|Live wire|Neutral wire|Earth wire|Return wire
A fuse wire should have a|Low melting point|High melting point|Very low resistance and large size|Magnetic core
In India, the mains frequency is|50 Hz|60 Hz|100 Hz|25 Hz
The unit of capacitance is the|Farad|Henry|Ohm|Weber
A diode mainly lets current flow|In one direction|In both directions|Only when hot|Only as AC
A bridge rectifier uses how many diodes?|4|2|1|6
The capacitor after a rectifier is used to|Smooth the output|Raise the frequency|Break the circuit|Reverse the polarity
A Zener diode is used for|Voltage regulation|Amplifying sound|Storing charge|Measuring current
The three parts of a bipolar transistor are|Emitter, base, collector|Anode, grid, cathode|Source, gate, drain|Input, output, earth
The control electrode of a triode valve is the|Grid|Anode|Filament|Base
An ammeter is connected in|Series|Parallel|Either way|Reverse only
A capacitor-start motor uses its capacitor to give|Starting torque|Lower voltage|Braking|Extra weight
A megger is used to measure|Insulation resistance|Frequency|Current in a coil|Speed
`,
ai:String.raw`
Learning from examples that have labels is|Supervised learning|Unsupervised learning|Reinforcement learning|Clustering
Putting similar items in groups without labels is|Clustering|Classification|Regression|Labelling
An agent that learns from rewards uses|Reinforcement learning|Supervised learning|Rule lookup|Regression
Predicting a house price is a problem of|Regression|Classification|Clustering|Search
Deciding whether an email is spam is|Classification|Regression|Clustering|Translation
A model that does well in training but badly on new data is|Overfitted|Underfitted|Balanced|Pruned
Which function gives 0 for negative inputs and x otherwise?|ReLU|Sigmoid|Tanh|Softmax
The sigmoid function gives values between|0 and 1|−1 and 1|0 and 100|Any two numbers
Working out how much each weight adds to the error uses|Backpropagation|Tokenisation|Clustering|Sampling
The layers between input and output are called|Hidden layers|Loss layers|Outer layers|Memory layers
CNNs are used most often for|Images|Sorting numbers|Databases|Spreadsheets
Which data is kept aside to judge the final model?|Test set|Training set|Labels only|Weights
In a confusion matrix, a false positive is|Predicted yes, really no|Predicted no, really yes|Predicted yes, really yes|Predicted no, really no
One full pass over the training data is|An epoch|A batch|A layer|A neuron
How big each update of the weights is depends on the|Learning rate|Number of labels|Test accuracy|Screen size
A digital image is made of|Pixels|Neurons|Tokens|Vectors only
Who proposed the imitation game as a test of machine thinking?|Alan Turing|John von Neumann|Ada Lovelace|Charles Babbage
Unfair results caused by unbalanced data are called|Bias|Noise|Variance only|Drift
`
});
