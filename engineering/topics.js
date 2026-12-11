/* Engineering (FE Other Disciplines) data: the topics, the symbol bar sets, and the
   suggested meanings and units for the Variables list.
   Everything here is plain data, so it is safe to add to or reword.

   Symbol entries are [latex, name, text]:
     latex  what goes into an equation box. #? is an empty slot to fill in, #0 is whatever was selected.
     name   the tooltip.
     text   (optional) what is typed into a Notes box. Without it, Notes get the latex as $...$ math. */
(function () {
  const TOPICS = [
    { id: 'math', name: 'Mathematics', short: 'Math' },
    { id: 'prob', name: 'Probability & Statistics', short: 'Prob & Stats' },
    { id: 'chem', name: 'Chemistry', short: 'Chemistry' },
    { id: 'instr', name: 'Instrumentation & Controls', short: 'Instr & Controls' },
    { id: 'ethics', name: 'Engineering Ethics & Societal Impacts', short: 'Ethics' },
    { id: 'safety', name: 'Safety, Health & Environment', short: 'Safety & Health' },
    { id: 'econ', name: 'Engineering Economics', short: 'Economics' },
    { id: 'statics', name: 'Statics', short: 'Statics' },
    { id: 'dynamics', name: 'Dynamics', short: 'Dynamics' },
    { id: 'strength', name: 'Strength of Materials', short: 'Strength of Mat.' },
    { id: 'materials', name: 'Materials', short: 'Materials' },
    { id: 'fluids', name: 'Fluid Mechanics', short: 'Fluids' },
    { id: 'elec', name: 'Basic Electrical Engineering', short: 'Electrical' },
    { id: 'thermo', name: 'Thermodynamics & Heat Transfer', short: 'Thermo & Heat' }
  ];

  // Always-visible row.
  const COMMON = [
    ['\\alpha', 'alpha', 'α'], ['\\beta', 'beta', 'β'], ['\\gamma', 'gamma', 'γ'], ['\\delta', 'delta', 'δ'], ['\\Delta', 'Delta (change in)', 'Δ'],
    ['\\theta', 'theta', 'θ'], ['\\lambda', 'lambda', 'λ'], ['\\mu', 'mu', 'μ'], ['\\pi', 'pi', 'π'], ['\\rho', 'rho', 'ρ'],
    ['\\sigma', 'sigma', 'σ'], ['\\tau', 'tau', 'τ'], ['\\phi', 'phi', 'φ'], ['\\omega', 'omega', 'ω'], ['\\Omega', 'Omega (ohms)', 'Ω'],
    ['\\varepsilon', 'epsilon', 'ε'], ['\\eta', 'eta', 'η'], ['\\nu', 'nu', 'ν'],
    ['\\pm', 'plus or minus', '±'], ['\\times', 'times', '×'], ['\\div', 'divide', '÷'], ['\\cdot', 'dot (multiply)', '·'],
    ['\\frac{#0}{#?}', 'fraction ( / )'], ['\\sqrt{#0}', 'square root (sqrt)', '√'], ['\\sqrt[3]{#0}', 'cube root', '∛'],
    ['#@^{2}', 'squared', '²'], ['#@^{3}', 'cubed', '³'], ['#@^{#?}', 'power ( ^ )'], ['#@_{#?}', 'subscript ( _ )'],
    ['\\approx', 'approximately', '≈'], ['\\ne', 'not equal', '≠'], ['\\le', 'less than or equal', '≤'], ['\\ge', 'greater than or equal', '≥'],
    ['^{\\circ}', 'degrees', '°'], ['\\infty', 'infinity', '∞'], ['\\to', 'goes to / yields', '→'],
    ['\\sum_{#?}^{#?}', 'sum', 'Σ'], ['\\int_{#?}^{#?}', 'integral', '∫'], ['\\partial', 'partial', '∂'], ['\\left(#0\\right)', 'brackets ( )']
  ];

  // One set per topic, picked from the dropdown.
  const SETS = {
    math: [
      ['\\frac{d}{dx}', 'derivative d/dx'], ['\\frac{d#?}{d#?}', 'derivative dy/dx'], ['\\frac{d^{2}#?}{d#?^{2}}', 'second derivative'], ['\\frac{\\partial #?}{\\partial #?}', 'partial derivative'],
      ['#@\'', 'prime (first derivative)', '′'], ['#@\'\'', 'double prime', '″'], ['\\dot{#?}', 'dot (time derivative)'],
      ['\\int #0\\,d#?', 'indefinite integral'], ['\\int_{#?}^{#?}#0\\,d#?', 'definite integral'], ['\\iint', 'double integral', '∬'], ['\\oint', 'loop integral', '∮'],
      ['\\lim_{#?\\to #?}', 'limit'], ['\\sum_{n=1}^{\\infty}', 'series'], ['\\prod_{#?}^{#?}', 'product', '∏'], ['#@!', 'factorial', '!'],
      ['\\sin', 'sin'], ['\\cos', 'cos'], ['\\tan', 'tan'], ['\\sin^{-1}', 'arcsin'], ['\\cos^{-1}', 'arccos'], ['\\tan^{-1}', 'arctan'],
      ['\\sec', 'sec'], ['\\csc', 'csc'], ['\\cot', 'cot'], ['\\sinh', 'sinh'], ['\\cosh', 'cosh'],
      ['\\ln', 'natural log'], ['\\log', 'log'], ['\\log_{#?}', 'log base'], ['e^{#?}', 'e to the power'],
      ['\\nabla', 'gradient (del)', '∇'], ['\\vec{#?}', 'vector'], ['\\hat{#?}', 'unit vector'], ['\\left|#0\\right|', 'absolute value / magnitude'],
      ['\\begin{bmatrix}#? & #?\\\\ #? & #?\\end{bmatrix}', '2×2 matrix'], ['\\begin{bmatrix}#? & #? & #?\\\\ #? & #? & #?\\\\ #? & #? & #?\\end{bmatrix}', '3×3 matrix'],
      ['\\begin{vmatrix}#? & #?\\\\ #? & #?\\end{vmatrix}', 'determinant'], ['#@^{T}', 'transpose'], ['#@^{-1}', 'inverse'], ['\\det', 'det'],
      ['\\cdot', 'dot product', '·'], ['\\times', 'cross product', '×'], ['\\angle', 'angle', '∠'], ['\\perp', 'perpendicular', '⊥'], ['\\parallel', 'parallel', '∥'],
      ['\\in', 'element of', '∈'], ['\\forall', 'for all', '∀'], ['\\exists', 'there exists', '∃'], ['\\Rightarrow', 'implies', '⇒'], ['\\equiv', 'identical', '≡'],
      ['\\propto', 'proportional to', '∝'], ['\\pi', 'pi', 'π'], ['i', 'imaginary unit'], ['x_{n+1}', 'next iterate'], ['\\left\\lbrace #0\\right\\rbrace', 'braces { }']
    ],
    prob: [
      ['\\mu', 'population mean', 'μ'], ['\\sigma', 'standard deviation', 'σ'], ['\\sigma^{2}', 'variance', 'σ²'], ['\\bar{x}', 'sample mean', 'x̄'], ['s', 'sample std dev'], ['s^{2}', 'sample variance', 's²'],
      ['\\hat{p}', 'sample proportion', 'p̂'], ['\\hat{y}', 'predicted y', 'ŷ'], ['P\\left(#?\\right)', 'probability P( )'], ['P\\left(#?\\mid #?\\right)', 'conditional probability P(A|B)'],
      ['\\mid', 'given', '|'], ['\\cap', 'and (intersection)', '∩'], ['\\cup', 'or (union)', '∪'], ['#@^{c}', 'complement'], ['\\varnothing', 'empty set', '∅'],
      ['\\binom{#?}{#?}', 'combinations nCr'], ['_{#?}P_{#?}', 'permutations nPr'], ['#@!', 'factorial', '!'],
      ['E\\left[#?\\right]', 'expected value E[ ]'], ['\\operatorname{Var}\\left(#?\\right)', 'variance Var( )'], ['\\operatorname{Cov}\\left(#?\\right)', 'covariance'],
      ['\\sum_{i=1}^{n}', 'sum i=1..n'], ['x_{i}', 'x sub i'], ['\\sqrt{n}', '√n'], ['\\frac{\\sigma}{\\sqrt{n}}', 'standard error'],
      ['z_{\\alpha/2}', 'z alpha/2'], ['t_{\\alpha/2,\\,n-1}', 't critical'], ['\\chi^{2}', 'chi-square', 'χ²'], ['F', 'F statistic'],
      ['\\alpha', 'significance level', 'α'], ['\\beta', 'type II error', 'β'], ['H_{0}', 'null hypothesis', 'H₀'], ['H_{1}', 'alternative hypothesis', 'H₁'],
      ['r', 'correlation coefficient'], ['R^{2}', 'coefficient of determination', 'R²'], ['\\rho', 'population correlation', 'ρ'], ['\\lambda', 'Poisson rate', 'λ'],
      ['S_{xx}', 'Sxx'], ['S_{xy}', 'Sxy'], ['b_{0}', 'intercept'], ['b_{1}', 'slope'], ['\\nu', 'degrees of freedom', 'ν'],
      ['\\Phi\\left(#?\\right)', 'normal CDF Φ( )'], ['\\le', 'at most', '≤'], ['\\ge', 'at least', '≥'], ['\\sim', 'distributed as', '~'], ['\\approx', 'approximately', '≈']
    ],
    chem: [
      ['\\to', 'yields', '→'], ['\\rightleftharpoons', 'equilibrium', '⇌'], ['\\uparrow', 'gas given off', '↑'], ['\\downarrow', 'precipitate', '↓'],
      ['#@^{+}', 'plus charge', '⁺'], ['#@^{-}', 'minus charge', '⁻'], ['#@^{2+}', '2+ charge', '²⁺'], ['#@^{2-}', '2− charge', '²⁻'], ['#@^{3+}', '3+ charge', '³⁺'],
      ['e^{-}', 'electron', 'e⁻'], ['H^{+}', 'hydrogen ion', 'H⁺'], ['OH^{-}', 'hydroxide', 'OH⁻'], ['H_{3}O^{+}', 'hydronium', 'H₃O⁺'],
      ['\\left[#?\\right]', 'concentration [ ]'], ['\\mathrm{pH}', 'pH', 'pH'], ['\\mathrm{pOH}', 'pOH', 'pOH'], ['\\mathrm{p}K_{a}', 'pKa', 'pKa'],
      ['K_{a}', 'Ka', 'Ka'], ['K_{b}', 'Kb', 'Kb'], ['K_{w}', 'Kw', 'Kw'], ['K_{sp}', 'Ksp', 'Ksp'], ['K_{eq}', 'Keq', 'Keq'], ['Q', 'reaction quotient'],
      ['\\Delta G^{\\circ}', 'standard Gibbs energy', 'ΔG°'], ['\\Delta H', 'enthalpy change', 'ΔH'], ['\\Delta S', 'entropy change', 'ΔS'], ['E^{\\circ}', 'standard potential', 'E°'],
      ['E_{cell}', 'cell potential'], ['\\log', 'log'], ['\\ln', 'ln'], ['10^{#?}', '10 to the power'], ['#@\\times10^{#?}', 'scientific notation'],
      ['_{(aq)}', 'aqueous', '(aq)'], ['_{(s)}', 'solid', '(s)'], ['_{(l)}', 'liquid', '(l)'], ['_{(g)}', 'gas', '(g)'],
      ['\\mathrm{mol}', 'mol', 'mol'], ['\\mathrm{M}', 'molar (mol/L)', 'M'], ['\\mathrm{g/mol}', 'g/mol', 'g/mol'], ['\\mathrm{L}', 'litres', 'L'], ['\\mathrm{atm}', 'atm', 'atm'], ['\\mathrm{K}', 'kelvin', 'K'],
      ['^{\\circ}\\mathrm{C}', 'degrees C', '°C'], ['\\mathrm{kJ}', 'kJ', 'kJ'], ['\\mathrm{V}', 'volts', 'V'],
      ['O_{2}', 'oxygen', 'O₂'], ['CO_{2}', 'carbon dioxide', 'CO₂'], ['H_{2}O', 'water', 'H₂O'], ['H_{2}', 'hydrogen', 'H₂'], ['N_{2}', 'nitrogen', 'N₂'], ['CH_{4}', 'methane', 'CH₄'],
      ['#@_{2}', 'subscript 2', '₂'], ['#@_{3}', 'subscript 3', '₃'], ['#@_{4}', 'subscript 4', '₄'], ['\\cdot', 'hydrate dot', '·']
    ],
    instr: [
      ['G\\left(s\\right)', 'G(s)'], ['H\\left(s\\right)', 'H(s)'], ['\\frac{G}{1+GH}', 'closed loop'], ['\\frac{Y\\left(s\\right)}{X\\left(s\\right)}', 'transfer function'],
      ['\\frac{K}{\\tau s+1}', 'first-order system'], ['\\frac{\\omega_{n}^{2}}{s^{2}+2\\zeta\\omega_{n}s+\\omega_{n}^{2}}', 'second-order system'],
      ['s', 'Laplace variable'], ['\\mathcal{L}', 'Laplace transform', 'ℒ'], ['\\mathcal{L}^{-1}', 'inverse Laplace'], ['\\tau', 'time constant', 'τ'], ['\\zeta', 'damping ratio', 'ζ'],
      ['\\omega_{n}', 'natural frequency', 'ωₙ'], ['\\omega_{d}', 'damped frequency', 'ω_d'], ['K_{p}', 'proportional gain'], ['K_{i}', 'integral gain'], ['K_{d}', 'derivative gain'],
      ['e\\left(t\\right)', 'error signal'], ['\\int_{0}^{t}', 'integral 0..t'], ['\\frac{d}{dt}', 'd/dt'], ['\\lim_{s\\to 0}', 'final value'],
      ['f_{s}', 'sampling frequency'], ['\\ge 2f_{max}', 'Nyquist'], ['2^{n}', '2 to the n (bits)'], ['\\frac{V_{FS}}{2^{n}}', 'resolution'], ['V_{out}', 'V out'], ['V_{in}', 'V in'],
      ['\\mathrm{dB}', 'decibels', 'dB'], ['20\\log_{10}', '20 log₁₀'], ['\\angle', 'phase angle', '∠'], ['\\mathrm{Hz}', 'hertz', 'Hz'], ['\\mathrm{rad/s}', 'rad/s', 'rad/s'],
      ['\\overline{#?}', 'NOT (bar)'], ['\\cdot', 'AND', '·'], ['+', 'OR', '+'], ['\\oplus', 'XOR', '⊕'], ['\\land', 'AND (logic)', '∧'], ['\\lor', 'OR (logic)', '∨'], ['\\lnot', 'NOT (logic)', '¬'],
      ['R_{0}\\left(1+\\alpha\\Delta T\\right)', 'RTD'], ['\\mathrm{GF}', 'gauge factor', 'GF'], ['\\frac{\\Delta R}{R}', 'ΔR/R'], ['\\varepsilon', 'strain', 'ε'], ['\\Omega', 'ohms', 'Ω'],
      ['^{\\circ}\\mathrm{C}', 'degrees C', '°C'], ['\\mathrm{mA}', 'milliamps', 'mA'], ['\\mu', 'micro', 'µ']
    ],
    ethics: [
      ['\\checkmark', 'yes / meets code', '✓'], ['\\times', 'no / violates', '✗'], ['\\to', 'leads to', '→'], ['\\Rightarrow', 'therefore', '⇒'], ['\\therefore', 'therefore', '∴'],
      ['\\S', 'section', '§'], ['\\#', 'number', '#'], ['\\%', 'percent', '%'], ['\\$', 'dollars', '$'], ['\\uparrow', 'increase', '↑'], ['\\downarrow', 'decrease', '↓'],
      ['\\ge', 'at least', '≥'], ['\\le', 'at most', '≤'], ['\\ne', 'not equal', '≠'], ['\\approx', 'about', '≈'], ['\\Delta', 'change', 'Δ'],
      ['\\mathrm{PE}', 'professional engineer', 'PE'], ['\\mathrm{EIT}', 'engineer in training', 'EIT'], ['\\mathrm{NCEES}', 'NCEES', 'NCEES'], ['\\mathrm{LCA}', 'life-cycle analysis', 'LCA'],
      ['\\mathrm{CO_{2}e}', 'CO₂ equivalent', 'CO₂e'], ['\\mathrm{kg\\,CO_{2}e}', 'kg CO₂e', 'kg CO₂e'], ['\\sum', 'total', 'Σ'], ['\\frac{#?}{#?}', 'fraction']
    ],
    safety: [
      ['\\mathrm{TWA}', 'time-weighted average', 'TWA'], ['\\mathrm{PEL}', 'permissible exposure limit', 'PEL'], ['\\mathrm{TLV}', 'threshold limit value', 'TLV'], ['\\mathrm{STEL}', 'short-term exposure limit', 'STEL'], ['\\mathrm{IDLH}', 'IDLH', 'IDLH'],
      ['\\frac{\\sum C_{i}T_{i}}{8}', 'TWA formula'], ['\\sum\\frac{C_{i}}{T_{i}}', 'noise dose / mixture sum'], ['\\frac{C_{1}}{T_{1}}+\\frac{C_{2}}{T_{2}}', 'mixture rule'],
      ['\\mathrm{ppm}', 'parts per million', 'ppm'], ['\\mathrm{mg/m^{3}}', 'mg/m³', 'mg/m³'], ['\\frac{\\mathrm{ppm}\\times MW}{24.45}', 'ppm → mg/m³'], ['\\mathrm{dBA}', 'dBA', 'dBA'],
      ['t_{1/2}', 'half-life', 't½'], ['\\lambda', 'decay constant', 'λ'], ['N_{0}e^{-\\lambda t}', 'radioactive decay'], ['\\frac{\\ln 2}{t_{1/2}}', 'λ from half-life'], ['\\frac{1}{d^{2}}', 'inverse square'],
      ['\\mathrm{Bq}', 'becquerel', 'Bq'], ['\\mathrm{Ci}', 'curie', 'Ci'], ['\\mathrm{Sv}', 'sievert', 'Sv'], ['\\mathrm{rem}', 'rem', 'rem'], ['\\mathrm{Gy}', 'gray', 'Gy'],
      ['O_{2}', 'oxygen', 'O₂'], ['CO', 'carbon monoxide', 'CO'], ['CO_{2}', 'carbon dioxide', 'CO₂'], ['CH_{4}', 'methane', 'CH₄'], ['H_{2}S', 'hydrogen sulfide', 'H₂S'], ['\\mathrm{Rn}', 'radon', 'Rn'],
      ['\\mathrm{LEL}', 'lower explosive limit', 'LEL'], ['\\mathrm{UEL}', 'upper explosive limit', 'UEL'], ['\\%', 'percent', '%'],
      ['Q', 'ventilation rate'], ['\\frac{G}{C}K', 'dilution ventilation'], ['\\mathrm{ACH}', 'air changes per hour', 'ACH'], ['\\mathrm{cfm}', 'ft³/min', 'cfm'], ['\\mathrm{m^{3}/s}', 'm³/s', 'm³/s'],
      ['\\mathrm{HQ}', 'hazard quotient', 'HQ'], ['\\mathrm{RfD}', 'reference dose', 'RfD'], ['\\mathrm{SF}', 'slope factor', 'SF'], ['\\mathrm{LD}_{50}', 'LD50', 'LD₅₀'], ['\\mathrm{LC}_{50}', 'LC50', 'LC₅₀'],
      ['\\mathrm{mA}', 'milliamps', 'mA'], ['V=IR', 'Ohm\'s law'], ['\\Omega', 'ohms', 'Ω'], ['^{\\circ}\\mathrm{F}', 'degrees F', '°F'], ['^{\\circ}\\mathrm{C}', 'degrees C', '°C']
    ],
    econ: [
      ['\\left(P/F,\\,i\\%,\\,n\\right)', '(P/F, i, n)'], ['\\left(F/P,\\,i\\%,\\,n\\right)', '(F/P, i, n)'], ['\\left(P/A,\\,i\\%,\\,n\\right)', '(P/A, i, n)'], ['\\left(A/P,\\,i\\%,\\,n\\right)', '(A/P, i, n)'],
      ['\\left(F/A,\\,i\\%,\\,n\\right)', '(F/A, i, n)'], ['\\left(A/F,\\,i\\%,\\,n\\right)', '(A/F, i, n)'], ['\\left(P/G,\\,i\\%,\\,n\\right)', '(P/G, i, n)'], ['\\left(A/G,\\,i\\%,\\,n\\right)', '(A/G, i, n)'],
      ['\\left(1+i\\right)^{n}', '(1+i)ⁿ'], ['\\left(1+i\\right)^{-n}', '(1+i)⁻ⁿ'], ['\\frac{\\left(1+i\\right)^{n}-1}{i\\left(1+i\\right)^{n}}', 'P/A factor'], ['\\frac{i\\left(1+i\\right)^{n}}{\\left(1+i\\right)^{n}-1}', 'A/P factor'],
      ['\\left(1+\\frac{r}{m}\\right)^{m}-1', 'effective rate'], ['e^{r}-1', 'continuous effective rate'], ['P', 'present worth'], ['F', 'future worth'], ['A', 'annual amount'], ['G', 'gradient'],
      ['i', 'interest rate'], ['i_{e}', 'effective rate'], ['n', 'periods'], ['\\mathrm{BV}', 'book value', 'BV'], ['D_{j}', 'depreciation year j'], ['S', 'salvage value'],
      ['\\frac{C-S}{n}', 'straight-line depreciation'], ['\\mathrm{MARR}', 'MARR', 'MARR'], ['\\mathrm{ROR}', 'rate of return', 'ROR'], ['\\mathrm{IRR}', 'internal rate of return', 'IRR'],
      ['\\frac{B}{C}', 'benefit-cost ratio'], ['\\mathrm{PW}', 'present worth', 'PW'], ['\\mathrm{AW}', 'annual worth', 'AW'], ['\\mathrm{FW}', 'future worth', 'FW'], ['\\mathrm{EUAC}', 'EUAC', 'EUAC'],
      ['\\$', 'dollars', '$'], ['\\%', 'percent', '%'], ['\\sum_{t=0}^{n}', 'sum over years'], ['E\\left[#?\\right]', 'expected value'], ['p_{i}', 'probability'], ['\\Delta', 'incremental', 'Δ'],
      ['\\mathrm{yr}', 'year', 'yr'], ['/\\mathrm{yr}', 'per year', '/yr']
    ],
    statics: [
      ['\\vec{F}', 'force vector'], ['\\hat{i}', 'i hat', 'î'], ['\\hat{j}', 'j hat', 'ĵ'], ['\\hat{k}', 'k hat', 'k̂'], ['\\vec{r}\\times\\vec{F}', 'moment r × F'],
      ['\\sum F_{x}=0', 'ΣFx = 0'], ['\\sum F_{y}=0', 'ΣFy = 0'], ['\\sum F_{z}=0', 'ΣFz = 0'], ['\\sum M=0', 'ΣM = 0'], ['\\sum M_{O}', 'ΣM about O'],
      ['F_{x}', 'Fx'], ['F_{y}', 'Fy'], ['R_{x}', 'reaction x'], ['R_{y}', 'reaction y'], ['F\\cos\\theta', 'F cos θ'], ['F\\sin\\theta', 'F sin θ'],
      ['\\sqrt{F_{x}^{2}+F_{y}^{2}}', 'resultant magnitude'], ['\\tan^{-1}\\left(\\frac{F_{y}}{F_{x}}\\right)', 'resultant angle'], ['\\mu_{s}', 'static friction coefficient', 'μs'], ['\\mu_{s}N', 'μs N'],
      ['\\bar{x}', 'centroid x', 'x̄'], ['\\bar{y}', 'centroid y', 'ȳ'], ['\\frac{\\sum A_{i}\\bar{x}_{i}}{\\sum A_{i}}', 'composite centroid'],
      ['I_{x}', 'Ix'], ['I_{y}', 'Iy'], ['I_{c}', 'I centroidal'], ['I+Ad^{2}', 'parallel axis'], ['\\frac{bh^{3}}{12}', 'rectangle I'], ['\\frac{\\pi r^{4}}{4}', 'circle I'], ['J', 'polar moment'],
      ['r_{g}=\\sqrt{\\frac{I}{A}}', 'radius of gyration'], ['W=mg', 'weight'], ['g_{c}', 'gc'], ['\\mathrm{N}', 'newtons', 'N'], ['\\mathrm{kN}', 'kilonewtons', 'kN'], ['\\mathrm{lbf}', 'pound-force', 'lbf'],
      ['\\mathrm{lbm}', 'pound-mass', 'lbm'], ['\\mathrm{slug}', 'slug', 'slug'], ['\\mathrm{kip}', 'kip', 'kip'], ['\\mathrm{N\\cdot m}', 'N·m', 'N·m'], ['\\mathrm{ft\\cdot lbf}', 'ft·lbf', 'ft·lbf'],
      ['\\theta', 'angle', 'θ'], ['^{\\circ}', 'degrees', '°'], ['\\angle', 'angle', '∠'], ['\\circlearrowleft', 'counterclockwise', '↺'], ['\\circlearrowright', 'clockwise', '↻'], ['\\perp', 'perpendicular', '⊥']
    ],
    dynamics: [
      ['\\dot{x}', 'velocity (x dot)'], ['\\ddot{x}', 'acceleration (x double dot)'], ['\\dot{\\theta}', 'θ dot'], ['\\ddot{\\theta}', 'θ double dot'],
      ['v_{0}', 'initial velocity'], ['v_{0}t+\\frac{1}{2}at^{2}', 's = v₀t + ½at²'], ['v_{0}^{2}+2a\\left(s-s_{0}\\right)', 'v² formula'], ['\\frac{v^{2}}{\\rho}', 'normal acceleration'], ['r\\omega', 'rω'], ['r\\alpha', 'rα'], ['r\\omega^{2}', 'rω²'],
      ['\\omega', 'angular velocity', 'ω'], ['\\alpha', 'angular acceleration', 'α'], ['\\omega_{0}', 'initial angular velocity'], ['\\sum F=ma', 'ΣF = ma'], ['\\sum M=I\\alpha', 'ΣM = Iα'],
      ['I_{G}', 'I about mass centre'], ['I_{G}+md^{2}', 'parallel axis (mass)'], ['\\frac{1}{2}mv^{2}', 'kinetic energy'], ['\\frac{1}{2}I\\omega^{2}', 'rotational KE'], ['mgh', 'potential energy'], ['\\frac{1}{2}kx^{2}', 'spring energy'],
      ['T_{1}+V_{1}+U_{1\\to 2}=T_{2}+V_{2}', 'work-energy'], ['U_{1\\to 2}', 'work 1→2'], ['mv', 'momentum'], ['\\int F\\,dt', 'impulse'], ['m_{1}v_{1}+m_{2}v_{2}', 'momentum sum'], ['H_{O}', 'angular momentum'],
      ['e=\\frac{v_{2}\'-v_{1}\'}{v_{1}-v_{2}}', 'restitution'], ['\\mu_{k}', 'kinetic friction coefficient', 'μk'], ['\\mu_{k}N', 'μk N'], ['P=Fv', 'power'], ['\\eta', 'efficiency', 'η'],
      ['\\omega_{n}=\\sqrt{\\frac{k}{m}}', 'natural frequency'], ['f_{n}=\\frac{\\omega_{n}}{2\\pi}', 'f from ω'], ['\\tau=\\frac{2\\pi}{\\omega_{n}}', 'period'], ['\\zeta', 'damping ratio', 'ζ'], ['\\delta_{st}', 'static deflection'],
      ['\\hat{e}_{t}', 'tangent direction'], ['\\hat{e}_{n}', 'normal direction'], ['\\mathrm{m/s}', 'm/s', 'm/s'], ['\\mathrm{m/s^{2}}', 'm/s²', 'm/s²'], ['\\mathrm{rad/s}', 'rad/s', 'rad/s'], ['\\mathrm{rpm}', 'rpm', 'rpm'],
      ['\\mathrm{J}', 'joules', 'J'], ['\\mathrm{W}', 'watts', 'W'], ['\\mathrm{hp}', 'horsepower', 'hp'], ['\\mathrm{ft/s}', 'ft/s', 'ft/s'], ['\\mathrm{ft/s^{2}}', 'ft/s²', 'ft/s²']
    ],
    strength: [
      ['\\sigma', 'normal stress', 'σ'], ['\\tau', 'shear stress', 'τ'], ['\\varepsilon', 'normal strain', 'ε'], ['\\gamma', 'shear strain', 'γ'], ['\\delta', 'deformation', 'δ'], ['\\nu', 'Poisson\'s ratio', 'ν'],
      ['\\frac{P}{A}', 'P/A'], ['\\frac{PL}{AE}', 'axial deformation'], ['E\\varepsilon', 'Hooke\'s law'], ['\\frac{Mc}{I}', 'bending stress'], ['\\frac{My}{I}', 'My/I'], ['\\frac{VQ}{Ib}', 'transverse shear'],
      ['\\frac{Tr}{J}', 'torsion stress'], ['\\frac{TL}{GJ}', 'angle of twist'], ['\\frac{E}{2\\left(1+\\nu\\right)}', 'G from E'], ['\\alpha L\\Delta T', 'thermal deformation'],
      ['\\sigma_{x}', 'σx'], ['\\sigma_{y}', 'σy'], ['\\tau_{xy}', 'τxy'], ['\\sigma_{1}', 'σ1'], ['\\sigma_{2}', 'σ2'], ['\\tau_{max}', 'τmax'],
      ['\\frac{\\sigma_{x}+\\sigma_{y}}{2}', 'Mohr centre'], ['\\sqrt{\\left(\\frac{\\sigma_{x}-\\sigma_{y}}{2}\\right)^{2}+\\tau_{xy}^{2}}', 'Mohr radius'], ['\\sigma\'', 'von Mises stress', 'σ′'],
      ['\\sqrt{\\sigma_{1}^{2}-\\sigma_{1}\\sigma_{2}+\\sigma_{2}^{2}}', 'von Mises (2D)'], ['\\frac{\\pi^{2}EI}{\\left(KL\\right)^{2}}', 'Euler buckling'], ['\\frac{KL}{r}', 'slenderness'], ['P_{cr}', 'critical load'],
      ['\\frac{bh^{3}}{12}', 'rectangle I'], ['\\frac{\\pi d^{4}}{64}', 'circle I'], ['\\frac{\\pi d^{4}}{32}', 'circle J'], ['\\frac{I}{c}', 'section modulus'], ['\\frac{wL^{2}}{8}', 'max M, UDL simply supported'],
      ['\\frac{5wL^{4}}{384EI}', 'max deflection UDL'], ['\\frac{PL^{3}}{48EI}', 'max deflection centre load'], ['\\frac{PL}{4}', 'max M centre load'],
      ['\\mathrm{FS}', 'factor of safety', 'FS'], ['K_{t}', 'stress concentration'], ['S_{y}', 'yield strength'], ['S_{ut}', 'ultimate strength'], ['S_{e}', 'endurance limit'],
      ['\\mathrm{Pa}', 'pascals', 'Pa'], ['\\mathrm{kPa}', 'kPa', 'kPa'], ['\\mathrm{MPa}', 'MPa', 'MPa'], ['\\mathrm{GPa}', 'GPa', 'GPa'], ['\\mathrm{psi}', 'psi', 'psi'], ['\\mathrm{ksi}', 'ksi', 'ksi'], ['\\mathrm{in^{4}}', 'in⁴', 'in⁴'], ['\\mathrm{mm^{4}}', 'mm⁴', 'mm⁴']
    ],
    materials: [
      ['\\sigma', 'stress', 'σ'], ['\\varepsilon', 'strain', 'ε'], ['E', 'modulus of elasticity'], ['\\sigma_{y}', 'yield strength'], ['\\sigma_{UTS}', 'ultimate tensile strength'], ['\\%EL', 'percent elongation'],
      ['\\frac{\\Delta L}{L_{0}}', 'engineering strain'], ['\\ln\\left(\\frac{L}{L_{0}}\\right)', 'true strain'], ['K\\varepsilon^{n}', 'strain hardening'],
      ['K_{IC}', 'fracture toughness'], ['Y\\sigma\\sqrt{\\pi a}', 'stress intensity'], ['\\sqrt{\\pi a}', '√(πa)'], ['\\mathrm{MPa\\sqrt{m}}', 'MPa√m', 'MPa√m'],
      ['D_{0}e^{-Q/RT}', 'diffusion coefficient'], ['\\frac{C_{x}-C_{0}}{C_{s}-C_{0}}', 'Fick 2nd law ratio'], ['\\operatorname{erf}\\left(\\frac{x}{2\\sqrt{Dt}}\\right)', 'error function'], ['-D\\frac{dC}{dx}', 'Fick 1st law'],
      ['\\alpha', 'thermal expansion coefficient', 'α'], ['\\alpha\\Delta T', 'thermal strain'], ['k', 'thermal conductivity'], ['c_{p}', 'specific heat'], ['\\rho', 'density / resistivity', 'ρ'],
      ['\\frac{1}{\\rho}', 'conductivity'], ['nq\\mu', 'σ = nqμ'], ['\\frac{RL}{A}', 'resistivity from R'],
      ['W_{L}=\\frac{C_{\\alpha}-C_{0}}{C_{\\alpha}-C_{L}}', 'lever rule'], ['C_{0}', 'overall composition'], ['C_{L}', 'liquid composition'], ['C_{\\alpha}', 'α composition'], ['\\alpha+\\beta', 'two-phase'], ['L+\\alpha', 'liquid + α'],
      ['E_{c}=V_{f}E_{f}+V_{m}E_{m}', 'rule of mixtures'], ['V_{f}', 'fibre volume fraction'], ['\\mathrm{HB}', 'Brinell hardness', 'HB'], ['\\mathrm{HRC}', 'Rockwell C', 'HRC'],
      ['\\mathrm{wt\\%}', 'weight percent', 'wt%'], ['\\mathrm{at\\%}', 'atomic percent', 'at%'], ['^{\\circ}\\mathrm{C}', 'degrees C', '°C'], ['\\mathrm{K}', 'kelvin', 'K'], ['\\mathrm{GPa}', 'GPa', 'GPa'], ['\\mathrm{MPa}', 'MPa', 'MPa'],
      ['\\mathrm{FCC}', 'FCC', 'FCC'], ['\\mathrm{BCC}', 'BCC', 'BCC'], ['\\mathrm{HCP}', 'HCP', 'HCP'], ['\\rightleftharpoons', 'phase reaction', '⇌'], ['\\to', 'transforms to', '→']
    ],
    fluids: [
      ['\\rho', 'density', 'ρ'], ['\\gamma', 'specific weight', 'γ'], ['\\mu', 'dynamic viscosity', 'μ'], ['\\nu', 'kinematic viscosity', 'ν'], ['\\frac{\\mu}{\\rho}', 'ν = μ/ρ'], ['\\mathrm{SG}', 'specific gravity', 'SG'],
      ['\\gamma h', 'hydrostatic pressure'], ['\\rho gh', 'ρgh'], ['P_{atm}', 'atmospheric pressure'], ['P_{gage}', 'gage pressure'], ['\\gamma h_{c}A', 'force on submerged surface'], ['y_{c}+\\frac{I_{c}}{y_{c}A}', 'centre of pressure'],
      ['\\frac{P_{1}}{\\gamma}+\\frac{V_{1}^{2}}{2g}+z_{1}', 'Bernoulli (point 1)'], ['\\frac{P}{\\gamma}+\\frac{V^{2}}{2g}+z', 'energy head'], ['\\frac{V^{2}}{2g}', 'velocity head'], ['h_{f}', 'friction head loss'], ['h_{L}', 'head loss'],
      ['f\\frac{L}{D}\\frac{V^{2}}{2g}', 'Darcy-Weisbach'], ['K\\frac{V^{2}}{2g}', 'minor loss'], ['\\frac{\\rho VD}{\\mu}', 'Reynolds number'], ['\\frac{VD}{\\nu}', 'Re (ν form)'], ['\\frac{64}{\\mathrm{Re}}', 'laminar f'], ['\\mathrm{Re}', 'Reynolds number', 'Re'],
      ['\\frac{V}{\\sqrt{gL}}', 'Froude number'], ['\\frac{V}{c}', 'Mach number'], ['\\sqrt{kRT}', 'speed of sound'], ['Q=AV', 'continuity'], ['A_{1}V_{1}=A_{2}V_{2}', 'continuity 1→2'], ['\\dot{m}=\\rho AV', 'mass flow'],
      ['\\dot{m}\\left(V_{2}-V_{1}\\right)', 'momentum change'], ['\\frac{1.49}{n}AR_{H}^{2/3}S^{1/2}', 'Manning (USCS)'], ['\\frac{1}{n}AR_{H}^{2/3}S^{1/2}', 'Manning (SI)'], ['R_{H}=\\frac{A}{P_{w}}', 'hydraulic radius'],
      ['C_{D}\\frac{\\rho V^{2}}{2}A', 'drag force'], ['C_{d}A\\sqrt{2gh}', 'orifice / venturi'], ['\\sqrt{\\frac{2\\left(P_{0}-P\\right)}{\\rho}}', 'pitot tube'], ['\\frac{\\gamma QH}{\\eta}', 'pump power'], ['\\eta_{p}', 'pump efficiency'],
      ['\\frac{Q_{1}}{N_{1}D_{1}^{3}}', 'affinity (flow)'], ['\\frac{H_{1}}{N_{1}^{2}D_{1}^{2}}', 'affinity (head)'], ['PV=nRT', 'ideal gas'], ['P=\\rho RT', 'ideal gas (density)'], ['PV=ZnRT', 'real gas'], ['Z', 'compressibility factor'],
      ['\\mathrm{Pa}', 'pascals', 'Pa'], ['\\mathrm{kPa}', 'kPa', 'kPa'], ['\\mathrm{psi}', 'psi', 'psi'], ['\\mathrm{m^{3}/s}', 'm³/s', 'm³/s'], ['\\mathrm{gpm}', 'gal/min', 'gpm'], ['\\mathrm{cfs}', 'ft³/s', 'cfs'], ['\\mathrm{kg/m^{3}}', 'kg/m³', 'kg/m³'], ['\\mathrm{Pa\\cdot s}', 'Pa·s', 'Pa·s']
    ],
    elec: [
      ['\\Omega', 'ohms', 'Ω'], ['\\mathrm{k\\Omega}', 'kilohms', 'kΩ'], ['\\mathrm{M\\Omega}', 'megohms', 'MΩ'], ['\\mu\\mathrm{F}', 'microfarads', 'µF'], ['\\mathrm{mH}', 'millihenries', 'mH'], ['\\mathrm{V}', 'volts', 'V'], ['\\mathrm{A}', 'amps', 'A'], ['\\mathrm{W}', 'watts', 'W'],
      ['\\mathrm{VA}', 'volt-amps', 'VA'], ['\\mathrm{VAR}', 'reactive volt-amps', 'VAR'], ['\\mathrm{kWh}', 'kilowatt-hours', 'kWh'], ['\\mathrm{Hz}', 'hertz', 'Hz'],
      ['V=IR', 'Ohm\'s law'], ['P=VI', 'power'], ['I^{2}R', 'I²R'], ['\\frac{V^{2}}{R}', 'V²/R'], ['\\sum V=0', 'KVL'], ['\\sum I=0', 'KCL'], ['R_{1}+R_{2}', 'series'], ['\\frac{R_{1}R_{2}}{R_{1}+R_{2}}', 'parallel (two)'],
      ['\\parallel', 'in parallel', '∥'], ['\\frac{1}{\\frac{1}{R_{1}}+\\frac{1}{R_{2}}}', 'parallel (general)'], ['V_{s}\\frac{R_{2}}{R_{1}+R_{2}}', 'voltage divider'],
      ['j', 'imaginary unit j'], ['\\angle', 'phasor angle', '∠'], ['#@\\angle#?^{\\circ}', 'magnitude∠angle'], ['\\omega L', 'inductive reactance'], ['\\frac{1}{\\omega C}', 'capacitive reactance'], ['j\\omega L', 'jωL'], ['\\frac{1}{j\\omega C}', '1/(jωC)'],
      ['X_{L}', 'XL'], ['X_{C}', 'XC'], ['Z=R+jX', 'impedance'], ['\\left|Z\\right|', '|Z|'], ['\\sqrt{R^{2}+X^{2}}', '|Z| from R, X'], ['Z^{*}', 'complex conjugate'], ['\\overline{V}', 'phasor V'], ['\\overline{I}', 'phasor I'],
      ['V_{rms}', 'Vrms'], ['\\frac{V_{m}}{\\sqrt{2}}', 'rms of sine'], ['\\cos\\theta', 'power factor'], ['S=VI^{*}', 'complex power'], ['P+jQ', 'P + jQ'], ['\\sqrt{3}', '√3'], ['\\sqrt{3}V_{L}I_{L}\\cos\\theta', '3-phase power'],
      ['\\tau=RC', 'RC time constant'], ['\\tau=\\frac{L}{R}', 'RL time constant'], ['e^{-t/\\tau}', 'e^(−t/τ)'], ['1-e^{-t/\\tau}', '1 − e^(−t/τ)'], ['\\frac{1}{2\\pi\\sqrt{LC}}', 'resonant frequency'],
      ['\\frac{1}{2}CV^{2}', 'capacitor energy'], ['\\frac{1}{2}LI^{2}', 'inductor energy'], ['C\\frac{dv}{dt}', 'capacitor current'], ['L\\frac{di}{dt}', 'inductor voltage'], ['\\eta', 'efficiency', 'η'], ['\\frac{N_{1}}{N_{2}}', 'turns ratio']
    ],
    thermo: [
      ['\\dot{Q}', 'heat rate', 'Q̇'], ['\\dot{W}', 'power', 'Ẇ'], ['\\dot{m}', 'mass flow rate', 'ṁ'], ['Q-W=\\Delta U', 'first law (closed)'], ['\\dot{Q}-\\dot{W}=\\dot{m}\\left(h_{2}-h_{1}\\right)', 'first law (steady flow)'],
      ['h_{2}-h_{1}', 'Δh'], ['h_{f}', 'hf (sat. liquid)'], ['h_{g}', 'hg (sat. vapour)'], ['h_{fg}', 'hfg'], ['h_{f}+xh_{fg}', 'mixture enthalpy'], ['s_{f}+xs_{fg}', 'mixture entropy'], ['v_{f}+xv_{fg}', 'mixture specific volume'],
      ['x', 'quality'], ['c_{p}', 'cp'], ['c_{v}', 'cv'], ['k=\\frac{c_{p}}{c_{v}}', 'k ratio'], ['mc\\Delta T', 'm c ΔT'], ['\\dot{m}c_{p}\\Delta T', 'ṁ cp ΔT'],
      ['Pv=RT', 'ideal gas (specific)'], ['PV=mRT', 'ideal gas (mass)'], ['PV^{n}=C', 'polytropic'], ['\\frac{T_{2}}{T_{1}}=\\left(\\frac{P_{2}}{P_{1}}\\right)^{\\frac{k-1}{k}}', 'isentropic T-P'], ['\\int P\\,dV', 'boundary work'],
      ['\\Delta S', 'entropy change', 'ΔS'], ['\\int\\frac{\\delta Q}{T}', 'entropy integral'], ['c_{p}\\ln\\frac{T_{2}}{T_{1}}-R\\ln\\frac{P_{2}}{P_{1}}', 'ideal gas Δs'], ['S_{gen}\\ge 0', 'second law'],
      ['\\eta_{th}', 'thermal efficiency'], ['1-\\frac{T_{L}}{T_{H}}', 'Carnot efficiency'], ['\\frac{W_{net}}{Q_{H}}', 'cycle efficiency'], ['\\mathrm{COP}', 'coefficient of performance', 'COP'], ['\\frac{Q_{L}}{W}', 'COP refrigerator'], ['\\frac{Q_{H}}{W}', 'COP heat pump'],
      ['-kA\\frac{dT}{dx}', 'Fourier conduction'], ['\\frac{kA\\Delta T}{L}', 'conduction (wall)'], ['hA\\left(T_{s}-T_{\\infty}\\right)', 'convection'], ['\\varepsilon\\sigma AT^{4}', 'radiation'], ['\\sigma', 'Stefan-Boltzmann', 'σ'],
      ['\\frac{L}{kA}', 'conduction resistance'], ['\\frac{1}{hA}', 'convection resistance'], ['\\frac{\\ln\\left(r_{2}/r_{1}\\right)}{2\\pi kL}', 'cylinder resistance'], ['UA\\Delta T_{lm}', 'heat exchanger'],
      ['\\frac{\\Delta T_{1}-\\Delta T_{2}}{\\ln\\left(\\Delta T_{1}/\\Delta T_{2}\\right)}', 'LMTD'], ['\\phi', 'relative humidity', 'φ'], ['\\omega', 'humidity ratio', 'ω'], ['T_{wb}', 'wet bulb'], ['T_{db}', 'dry bulb'], ['T_{dp}', 'dew point'],
      ['\\frac{0.622P_{v}}{P-P_{v}}', 'humidity ratio formula'], ['\\mathrm{kJ/kg}', 'kJ/kg', 'kJ/kg'], ['\\mathrm{kJ/\\left(kg\\cdot K\\right)}', 'kJ/(kg·K)', 'kJ/(kg·K)'], ['\\mathrm{kPa}', 'kPa', 'kPa'], ['\\mathrm{K}', 'kelvin', 'K'], ['^{\\circ}\\mathrm{C}', 'degrees C', '°C'], ['\\mathrm{Btu}', 'Btu', 'Btu'], ['^{\\circ}\\mathrm{R}', 'degrees Rankine', '°R'],
      ['\\mathrm{CO}', 'carbon monoxide', 'CO'], ['\\mathrm{CO_{2}}', 'carbon dioxide', 'CO₂'], ['\\mathrm{NO_{x}}', 'NOx', 'NOx'], ['\\mathrm{A/F}', 'air-fuel ratio', 'A/F']
    ]
  };

  /* Suggested meanings for the Variables list: symbol -> [meaning, unit].
     Keys are written the way equations store them: F, F_x, F_{max}, \sigma, \sigma_{y}, \dot{m}, \Delta T.
     A symbol not listed for the card's topic falls back to GENERAL, then to its letter without the subscript. */
  const GENERAL = {
    F: ['force', 'N'], m: ['mass', 'kg'], g: ['acceleration due to gravity (9.81 m/s²)', 'm/s²'], t: ['time', 's'], v: ['velocity', 'm/s'], V: ['volume', 'm³'],
    a: ['acceleration', 'm/s²'], A: ['area', 'm²'], L: ['length', 'm'], d: ['diameter or distance', 'm'], D: ['diameter', 'm'], r: ['radius', 'm'], h: ['height', 'm'],
    x: ['position or distance in x', 'm'], y: ['position or distance in y', 'm'], z: ['position or elevation in z', 'm'], P: ['pressure', 'Pa'], T: ['temperature', 'K'],
    E: ['energy', 'J'], W: ['work or weight', 'J or N'], Q: ['heat or flow rate', 'J'], n: ['number (count)', ''], N: ['number', ''], k: ['constant', ''],
    '\\theta': ['angle', 'rad or °'], '\\alpha': ['angle or coefficient', ''], '\\beta': ['angle or coefficient', ''], '\\rho': ['density', 'kg/m³'], '\\eta': ['efficiency', ''],
    '\\omega': ['angular velocity', 'rad/s'], '\\lambda': ['wavelength or rate constant', ''], '\\mu': ['coefficient or mean', ''], '\\sigma': ['stress or standard deviation', ''],
    '\\tau': ['shear stress, torque or time constant', ''], '\\Delta': ['change', ''], b: ['width', 'm'], c: ['constant', ''], C: ['constant', ''], R: ['resistance or radius', ''],
    I: ['current or moment of inertia', ''], s: ['displacement', 'm'], u: ['velocity component', 'm/s'], w: ['distributed load or width', ''], e: ['eccentricity or error', ''],
    f: ['frequency or function', ''], i: ['index or imaginary unit', ''], j: ['index or imaginary unit', ''], K: ['constant or coefficient', ''], M: ['moment or molar mass', ''],
    p: ['pressure or probability', ''], q: ['charge or heat flux', ''], H: ['height or head', 'm'], S: ['entropy or section modulus', ''], U: ['internal energy', 'J'], G: ['shear modulus or gain', '']
  };

  const VARS = {
    math: {
      x: ['independent variable', ''], y: ['dependent variable', ''], z: ['third coordinate', ''], f: ['function', ''], g: ['second function', ''], t: ['parameter or time', ''],
      n: ['number of terms / integer', ''], i: ['index (or imaginary unit √−1)', ''], k: ['constant', ''], a: ['coefficient or lower limit', ''], b: ['coefficient or upper limit', ''], c: ['constant', ''],
      m: ['slope', ''], r: ['radius', ''], h: ['step size or height', ''], A: ['matrix or area', ''], B: ['matrix', ''], C: ['constant of integration', ''], I: ['identity matrix', ''],
      '\\theta': ['angle', 'rad'], '\\phi': ['angle', 'rad'], '\\lambda': ['eigenvalue', ''], '\\varepsilon': ['error tolerance', ''], '\\epsilon': ['error tolerance', ''], N: ['number of iterations or intervals', ''],
      x_0: ['initial guess', ''], x_n: ['n-th approximation', ''], 'x_{n+1}': ['next approximation', ''], '\\Delta x': ['step size (change in x)', ''], R: ['radius', ''], e: ['eccentricity', '']
    },
    prob: {
      '\\mu': ['population mean', ''], '\\sigma': ['population standard deviation', ''], s: ['sample standard deviation', ''], '\\bar{x}': ['sample mean', ''], n: ['sample size', ''], N: ['population size', ''],
      p: ['probability of success / proportion', ''], '\\hat{p}': ['sample proportion', ''], q: ['probability of failure (1 − p)', ''], P: ['probability', ''], X: ['random variable', ''], x: ['value of the random variable', ''],
      x_i: ['i-th data value', ''], z: ['standard normal value (z-score)', ''], t: ['t statistic', ''], '\\alpha': ['significance level', ''], '\\beta': ['probability of type II error', ''], '\\chi': ['chi-square statistic (χ²)', ''],
      '\\nu': ['degrees of freedom', ''], r: ['sample correlation coefficient', ''], R: ['coefficient of determination (as R²)', ''], k: ['number of successes or classes', ''], '\\lambda': ['mean rate (Poisson)', 'events per interval'],
      '\\rho': ['population correlation coefficient', ''], E: ['expected value', ''], y: ['response (dependent) value', ''], '\\hat{y}': ['predicted value', ''], b_0: ['intercept', ''], b_1: ['slope', ''],
      a: ['intercept', ''], b: ['slope', ''], e: ['residual (error)', ''], '\\varepsilon': ['random error', ''], H_0: ['null hypothesis', ''], H_1: ['alternative hypothesis', ''], F: ['F statistic', ''],
      S_x: ['standard deviation of x', ''], '\\sigma_{\\bar{x}}': ['standard error of the mean', ''], m: ['number of samples', ''], f: ['frequency', '']
    },
    chem: {
      n: ['amount of substance', 'mol'], M: ['molarity (or molar mass)', 'mol/L'], m: ['mass', 'g'], V: ['volume', 'L'], P: ['pressure', 'atm'], T: ['absolute temperature', 'K'],
      R: ['gas constant (8.314 J/(mol·K) or 0.08206 L·atm/(mol·K))', ''], K: ['equilibrium constant', ''], K_a: ['acid dissociation constant', ''], K_b: ['base dissociation constant', ''], K_w: ['ion product of water (1.0×10⁻¹⁴)', ''], 'K_{sp}': ['solubility product constant', ''], 'K_{eq}': ['equilibrium constant', ''], Q: ['reaction quotient', ''], E: ['cell potential', 'V'], 'E_{cell}': ['cell potential', 'V'],
      F: ['Faraday constant (96,485 C/mol)', 'C/mol'], G: ['Gibbs free energy', 'kJ/mol'], H: ['enthalpy', 'kJ/mol'], S: ['entropy', 'J/(mol·K)'], '\\Delta G': ['change in Gibbs free energy', 'kJ/mol'],
      '\\Delta H': ['enthalpy change (heat of reaction)', 'kJ/mol'], '\\Delta S': ['entropy change', 'J/(mol·K)'], k: ['rate constant', ''], t: ['time', 's'], C: ['concentration', 'mol/L'], N: ['normality', 'eq/L'],
      z: ['number of electrons transferred', ''], I: ['current', 'A'], q: ['charge', 'C'], x: ['change in concentration', 'mol/L'], E_a: ['activation energy', 'J/mol'], A: ['frequency factor', ''], X: ['mole fraction', '']
    },
    instr: {
      G: ['forward-path transfer function', ''], H: ['feedback transfer function', ''], s: ['Laplace variable', '1/s'], K: ['gain', ''], '\\tau': ['time constant', 's'], '\\zeta': ['damping ratio', ''],
      '\\omega_n': ['natural frequency', 'rad/s'], '\\omega_{n}': ['natural frequency', 'rad/s'], '\\omega_d': ['damped natural frequency', 'rad/s'], '\\omega': ['frequency', 'rad/s'], f: ['frequency', 'Hz'], f_s: ['sampling frequency', 'Hz'],
      T: ['sampling period (or temperature)', 's'], V: ['voltage', 'V'], 'V_{out}': ['output voltage', 'V'], 'V_{in}': ['input voltage', 'V'], 'V_{FS}': ['full-scale voltage range', 'V'], R: ['resistance', 'Ω'], R_0: ['resistance at reference temperature', 'Ω'],
      '\\alpha': ['temperature coefficient of resistance', '1/°C'], '\\varepsilon': ['strain', ''], n: ['number of bits', ''], e: ['error signal', ''], r: ['reference input (set point)', ''], y: ['output', ''], u: ['controller output', ''],
      K_p: ['proportional gain', ''], K_i: ['integral gain', ''], K_d: ['derivative gain', ''], X: ['input', ''], Y: ['output', ''], t: ['time', 's'], t_r: ['rise time', 's'], t_s: ['settling time', 's'], t_p: ['peak time', 's'],
      M_p: ['maximum overshoot', ''], A: ['logic input A', ''], B: ['logic input B', ''], GF: ['gauge factor', ''], Q: ['resolution (quantization step)', 'V']
    },
    ethics: {
      n: ['number of years', ''], C: ['cost', '$'], B: ['benefit', '$'], E: ['environmental impact', '']
    },
    safety: {
      C: ['concentration', 'ppm or mg/m³'], C_i: ['concentration of exposure i', 'ppm or mg/m³'], T: ['allowed exposure time', 'h'], T_i: ['allowed time at level i', 'h'], t: ['time', 'h'], t_i: ['time at level i', 'h'],
      D: ['noise dose', '%'], L: ['sound level', 'dBA'], '\\lambda': ['decay constant', '1/s'], 't_{1/2}': ['half-life', 's'], N: ['number of atoms (amount remaining)', ''], N_0: ['initial number of atoms', ''],
      A: ['activity', 'Bq or Ci'], A_0: ['initial activity', 'Bq or Ci'], Q: ['ventilation rate', 'm³/s or cfm'], G: ['contaminant generation rate', 'mg/s'], K: ['mixing (safety) factor', ''], V: ['room volume', 'm³'],
      I: ['radiation intensity (or current)', ''], d: ['distance from source', 'm'], R: ['risk', ''], BW: ['body weight', 'kg'], MW: ['molecular weight', 'g/mol'], ED: ['exposure duration', 'yr'],
      HQ: ['hazard quotient', ''], '\\mu': ['attenuation coefficient', '1/cm'], x: ['shield thickness', 'cm']
    },
    econ: {
      P: ['present worth', '$'], F: ['future worth', '$'], A: ['uniform end-of-period amount', '$/yr'], G: ['arithmetic gradient', '$/yr'], g: ['geometric gradient rate', ''], i: ['interest rate per period', 'decimal'],
      i_e: ['effective annual interest rate', 'decimal'], r: ['nominal annual interest rate', 'decimal'], n: ['number of periods', 'yr'], m: ['compounding periods per year', ''], BV: ['book value', '$'],
      D: ['depreciation', '$/yr'], D_j: ['depreciation in year j', '$'], B: ['benefit', '$'], C: ['cost (initial cost)', '$'], S: ['salvage value', '$'], d: ['depreciation rate', ''], f: ['inflation rate', ''],
      E: ['expected value', '$'], p: ['probability', ''], p_i: ['probability of outcome i', ''], j: ['year', ''], t: ['year', ''], 'i_{f}': ['inflation-adjusted interest rate', '']
    },
    statics: {
      F: ['force', 'N (lbf)'], F_x: ['force, x-component', 'N'], F_y: ['force, y-component', 'N'], F_z: ['force, z-component', 'N'], R: ['resultant or reaction force', 'N'], R_x: ['reaction, x-component', 'N'], R_y: ['reaction, y-component', 'N'],
      M: ['moment', 'N·m'], M_O: ['moment about point O', 'N·m'], r: ['position vector / distance', 'm'], d: ['moment arm (perpendicular distance)', 'm'], W: ['weight', 'N (lbf)'], m: ['mass', 'kg (slug)'],
      g: ['acceleration due to gravity (9.81 m/s², 32.2 ft/s²)', 'm/s²'], g_c: ['gravitational constant (32.2 lbm·ft/(lbf·s²))', ''], N: ['normal force', 'N'], f: ['friction force', 'N'], '\\mu_s': ['coefficient of static friction', ''],
      '\\mu': ['coefficient of friction', ''], '\\theta': ['angle', '°'], '\\alpha': ['angle', '°'], '\\beta': ['angle', '°'], A: ['area', 'm²'], A_i: ['area of part i', 'm²'], '\\bar{x}': ['centroid, x-coordinate', 'm'], '\\bar{y}': ['centroid, y-coordinate', 'm'],
      I: ['area moment of inertia', 'm⁴'], I_x: ['moment of inertia about x-axis', 'm⁴'], I_y: ['moment of inertia about y-axis', 'm⁴'], I_c: ['centroidal moment of inertia', 'm⁴'], J: ['polar moment of inertia', 'm⁴'],
      r_g: ['radius of gyration', 'm'], k: ['radius of gyration', 'm'], x: ['x-coordinate / distance', 'm'], y: ['y-coordinate / distance', 'm'], z: ['z-coordinate', 'm'], w: ['distributed load', 'N/m'], L: ['length', 'm'],
      T: ['tension', 'N'], C: ['couple moment', 'N·m'], P: ['applied load', 'N'], b: ['base width', 'm'], h: ['height', 'm'], '\\hat{i}': ['unit vector in x', ''], '\\hat{j}': ['unit vector in y', ''], '\\hat{k}': ['unit vector in z', '']
    },
    dynamics: {
      s: ['position / displacement', 'm'], x: ['position', 'm'], v: ['velocity', 'm/s'], v_0: ['initial velocity', 'm/s'], a: ['acceleration', 'm/s²'], a_t: ['tangential acceleration', 'm/s²'], a_n: ['normal (centripetal) acceleration', 'm/s²'],
      t: ['time', 's'], '\\omega': ['angular velocity', 'rad/s'], '\\omega_0': ['initial angular velocity', 'rad/s'], '\\alpha': ['angular acceleration', 'rad/s²'], '\\theta': ['angular position', 'rad'], r: ['radius', 'm'],
      '\\rho': ['radius of curvature', 'm'], m: ['mass', 'kg'], F: ['force', 'N'], I: ['mass moment of inertia', 'kg·m²'], I_G: ['mass moment of inertia about the mass centre', 'kg·m²'], k: ['spring constant', 'N/m'],
      T: ['kinetic energy', 'J'], V: ['potential energy', 'J'], U: ['work', 'J'], W: ['weight', 'N'], P: ['power', 'W'], H_O: ['angular momentum about O', 'kg·m²/s'], e: ['coefficient of restitution', ''],
      '\\mu_k': ['coefficient of kinetic friction', ''], N: ['normal force', 'N'], f_n: ['natural frequency', 'Hz'], '\\omega_n': ['natural circular frequency', 'rad/s'], '\\tau': ['period of vibration', 's'], c: ['damping coefficient', 'N·s/m'],
      '\\zeta': ['damping ratio', ''], h: ['height', 'm'], g: ['acceleration due to gravity', 'm/s²'], M: ['moment (torque)', 'N·m'], '\\dot{x}': ['velocity', 'm/s'], '\\ddot{x}': ['acceleration', 'm/s²'],
      '\\dot{\\theta}': ['angular velocity', 'rad/s'], '\\ddot{\\theta}': ['angular acceleration', 'rad/s²'], d: ['distance', 'm'], '\\delta_{st}': ['static deflection', 'm'], '\\eta': ['efficiency', '']
    },
    strength: {
      '\\sigma': ['normal stress', 'Pa'], '\\tau': ['shear stress', 'Pa'], '\\varepsilon': ['normal strain', ''], '\\epsilon': ['normal strain', ''], '\\gamma': ['shear strain', 'rad'], E: ['modulus of elasticity', 'Pa'],
      G: ['shear modulus', 'Pa'], '\\nu': ['Poisson\'s ratio', ''], '\\delta': ['deformation (elongation)', 'm'], P: ['axial load', 'N'], A: ['cross-sectional area', 'm²'], L: ['length', 'm'], M: ['bending moment', 'N·m'],
      V: ['shear force', 'N'], I: ['area moment of inertia', 'm⁴'], c: ['distance from neutral axis to outer fibre', 'm'], y: ['distance from neutral axis (or deflection)', 'm'], Q: ['first moment of area', 'm³'],
      t: ['thickness', 'm'], b: ['width', 'm'], h: ['height', 'm'], T: ['torque', 'N·m'], J: ['polar moment of inertia', 'm⁴'], '\\phi': ['angle of twist', 'rad'], r: ['radius', 'm'], d: ['diameter', 'm'],
      '\\alpha': ['coefficient of thermal expansion', '1/°C'], '\\Delta T': ['temperature change', '°C'], 'P_{cr}': ['critical buckling load', 'N'], K: ['effective length factor', ''], S: ['section modulus', 'm³'],
      FS: ['factor of safety', ''], '\\sigma_1': ['maximum principal stress', 'Pa'], '\\sigma_2': ['minimum principal stress', 'Pa'], '\\sigma_x': ['normal stress in x', 'Pa'], '\\sigma_y': ['normal stress in y', 'Pa'],
      '\\tau_{xy}': ['shear stress on xy plane', 'Pa'], '\\tau_{max}': ['maximum shear stress', 'Pa'], '\\sigma_{avg}': ['average normal stress (Mohr circle centre)', 'Pa'], R: ['Mohr\'s circle radius', 'Pa'],
      S_y: ['yield strength', 'Pa'], 'S_{ut}': ['ultimate tensile strength', 'Pa'], S_e: ['endurance limit', 'Pa'], K_t: ['stress concentration factor', ''], w: ['distributed load', 'N/m'], v: ['beam deflection', 'm'], x: ['position along beam', 'm']
    },
    materials: {
      '\\sigma': ['stress (or electrical conductivity)', 'Pa'], '\\varepsilon': ['strain', ''], E: ['modulus of elasticity', 'GPa'], '\\rho': ['density (or electrical resistivity)', 'kg/m³'], '\\alpha': ['coefficient of thermal expansion', '1/°C'],
      k: ['thermal conductivity', 'W/(m·K)'], c: ['specific heat', 'J/(kg·K)'], c_p: ['specific heat', 'J/(kg·K)'], T: ['temperature', 'K'], D: ['diffusion coefficient', 'm²/s'], D_0: ['pre-exponential diffusion constant', 'm²/s'],
      Q: ['activation energy', 'J/mol'], R: ['gas constant (8.314 J/(mol·K))', 'J/(mol·K)'], C: ['concentration', 'wt% or kg/m³'], C_0: ['initial / overall composition', 'wt%'], C_s: ['surface concentration', 'wt%'], C_x: ['concentration at depth x', 'wt%'],
      C_L: ['liquid phase composition', 'wt%'], 'C_{\\alpha}': ['α phase composition', 'wt%'], W_L: ['weight fraction of liquid', ''], 'W_{\\alpha}': ['weight fraction of α', ''],
      x: ['depth / distance', 'm'], t: ['time', 's'], 'K_{IC}': ['plane-strain fracture toughness', 'MPa·√m'], K_I: ['stress intensity factor', 'MPa·√m'], Y: ['geometry factor', ''], a: ['crack length', 'm'],
      '\\sigma_y': ['yield strength', 'MPa'], '\\sigma_{UTS}': ['ultimate tensile strength', 'MPa'], n: ['strain-hardening exponent (or carrier density)', ''], K: ['strength coefficient', 'MPa'], L_0: ['original length', 'm'], L: ['length', 'm'],
      N: ['number of cycles', ''], V_f: ['fibre volume fraction', ''], V_m: ['matrix volume fraction', ''], E_c: ['composite modulus', 'GPa'], E_f: ['fibre modulus', 'GPa'], E_m: ['matrix modulus', 'GPa'],
      q: ['electron charge (1.6×10⁻¹⁹ C)', 'C'], '\\mu': ['charge carrier mobility', 'm²/(V·s)'], A: ['cross-sectional area', 'm²']
    },
    fluids: {
      '\\rho': ['density', 'kg/m³'], '\\gamma': ['specific weight', 'N/m³'], '\\mu': ['dynamic (absolute) viscosity', 'Pa·s'], '\\nu': ['kinematic viscosity', 'm²/s'], P: ['pressure', 'Pa'], p: ['pressure', 'Pa'], 'P_{atm}': ['atmospheric pressure', 'Pa'], h: ['height / depth / head', 'm'], h_f: ['head loss due to friction', 'm'], h_L: ['total head loss', 'm'], z: ['elevation', 'm'], V: ['average velocity', 'm/s'], v: ['velocity', 'm/s'],
      Q: ['volumetric flow rate', 'm³/s'], '\\dot{m}': ['mass flow rate', 'kg/s'], A: ['cross-sectional area', 'm²'], D: ['pipe diameter', 'm'], L: ['pipe length', 'm'], f: ['Darcy friction factor', ''], g: ['acceleration due to gravity', 'm/s²'],
      K: ['minor loss coefficient', ''], '\\tau': ['shear stress', 'Pa'], n: ['Manning roughness coefficient', ''], R_H: ['hydraulic radius', 'm'], S: ['channel slope', 'm/m'], C_d: ['discharge coefficient', ''], C_D: ['drag coefficient', ''],
      F_D: ['drag force', 'N'], '\\sigma': ['surface tension', 'N/m'], SG: ['specific gravity', ''], c: ['speed of sound', 'm/s'], M: ['Mach number', ''], k: ['ratio of specific heats', ''], R: ['gas constant', 'J/(kg·K)'],
      T: ['absolute temperature', 'K'], Z: ['compressibility factor', ''], '\\eta': ['efficiency', ''], '\\eta_p': ['pump efficiency', ''], W: ['power', 'W'], '\\dot{W}': ['power', 'W'], H: ['pump head', 'm'], N: ['rotational speed', 'rpm'],
      e: ['absolute pipe roughness', 'm'], '\\varepsilon': ['absolute pipe roughness', 'm'], F: ['force', 'N'], '\\theta': ['angle', '°'], y: ['flow depth', 'm'], y_c: ['depth to centroid', 'm'], h_c: ['depth to centroid', 'm'], I_c: ['centroidal moment of inertia', 'm⁴'],
      P_w: ['wetted perimeter', 'm'], m: ['mass', 'kg'], c_p: ['specific heat at constant pressure', 'J/(kg·K)'], H_1: ['pump head at condition 1', 'm'],
    },
    elec: {
      V: ['voltage', 'V'], I: ['current', 'A'], R: ['resistance', 'Ω'], P: ['real power', 'W'], Q: ['reactive power (or charge)', 'VAR'], q: ['charge', 'C'], W: ['energy', 'J'], t: ['time', 's'], C: ['capacitance', 'F'],
      L: ['inductance', 'H'], Z: ['impedance', 'Ω'], X: ['reactance', 'Ω'], X_L: ['inductive reactance', 'Ω'], X_C: ['capacitive reactance', 'Ω'], f: ['frequency', 'Hz'], '\\omega': ['angular frequency', 'rad/s'],
      '\\theta': ['phase angle', '°'], '\\phi': ['power-factor angle', '°'], S: ['apparent power', 'VA'], j: ['imaginary unit (√−1)', ''], G: ['conductance', 'S'], B: ['susceptance', 'S'], Y: ['admittance', 'S'],
      '\\rho': ['resistivity', 'Ω·m'], '\\eta': ['efficiency', ''], 'V_{rms}': ['rms voltage', 'V'], 'I_{rms}': ['rms current', 'A'], V_m: ['peak voltage', 'V'], I_m: ['peak current', 'A'], V_L: ['line voltage', 'V'], I_L: ['line current', 'A'],
      V_P: ['phase voltage', 'V'], I_P: ['phase current', 'A'], V_s: ['source voltage', 'V'], '\\tau': ['time constant', 's'], N: ['number of turns', ''], a: ['turns ratio', ''], E: ['electromotive force (EMF)', 'V'],
      v: ['instantaneous voltage', 'V'], i: ['instantaneous current', 'A'], n: ['speed', 'rpm'], T: ['torque', 'N·m'], k: ['constant', ''], pf: ['power factor', '']
    },
    thermo: {
      Q: ['heat transfer', 'kJ'], '\\dot{Q}': ['heat transfer rate', 'kW'], W: ['work', 'kJ'], '\\dot{W}': ['power', 'kW'], U: ['internal energy', 'kJ'], u: ['specific internal energy', 'kJ/kg'], H: ['enthalpy', 'kJ'],
      h: ['specific enthalpy (or convection coefficient, W/(m²·K))', 'kJ/kg'], S: ['entropy', 'kJ/K'], s: ['specific entropy', 'kJ/(kg·K)'], T: ['temperature', 'K'], P: ['pressure', 'kPa'], V: ['volume (or velocity)', 'm³'],
      v: ['specific volume', 'm³/kg'], m: ['mass', 'kg'], '\\dot{m}': ['mass flow rate', 'kg/s'], c_p: ['specific heat at constant pressure', 'kJ/(kg·K)'], c_v: ['specific heat at constant volume', 'kJ/(kg·K)'], c: ['specific heat', 'kJ/(kg·K)'],
      k: ['ratio of specific heats (or thermal conductivity, W/(m·K))', ''], R: ['gas constant', 'kJ/(kg·K)'], '\\bar{R}': ['universal gas constant (8.314 kJ/(kmol·K))', 'kJ/(kmol·K)'], n: ['polytropic exponent (or moles)', ''],
      '\\eta': ['efficiency', ''], '\\eta_{th}': ['thermal efficiency', ''], '\\varepsilon': ['emissivity', ''], '\\sigma': ['Stefan-Boltzmann constant (5.67×10⁻⁸ W/(m²·K⁴))', 'W/(m²·K⁴)'], A: ['area', 'm²'], L: ['thickness', 'm'],
      x: ['quality (vapour fraction)', ''], '\\phi': ['relative humidity', ''], '\\omega': ['humidity ratio', 'kg water/kg dry air'], 'T_{wb}': ['wet-bulb temperature', '°C'], 'T_{db}': ['dry-bulb temperature', '°C'], 'T_{dp}': ['dew-point temperature', '°C'],
      T_H: ['high (source) temperature', 'K'], T_L: ['low (sink) temperature', 'K'], Q_H: ['heat from high-temperature reservoir', 'kJ'], Q_L: ['heat from low-temperature reservoir', 'kJ'], 'W_{net}': ['net work', 'kJ'],
      T_s: ['surface temperature', 'K'], 'T_{\\infty}': ['free-stream (surrounding) temperature', 'K'], z: ['elevation', 'm'], g: ['acceleration due to gravity', 'm/s²'], P_v: ['vapour partial pressure', 'kPa'],
      '\\Delta T_{lm}': ['log-mean temperature difference', 'K'], 'S_{gen}': ['entropy generated', 'kJ/K'], h_f: ['enthalpy of saturated liquid', 'kJ/kg'], h_g: ['enthalpy of saturated vapour', 'kJ/kg'], 'h_{fg}': ['enthalpy of vaporization', 'kJ/kg'],
      r: ['radius', 'm'], '\\delta': ['thickness', 'm']
    }
  };
  // Tidy the tables: drop placeholder entries and accept both F_x and F_{x}.
  for (const t of Object.values(VARS).concat([GENERAL])) for (const k of Object.keys(t)) {
    if (!t[k]) { delete t[k]; continue; }
    const m = k.match(/^(.*)_([A-Za-z0-9])$/);
    if (m && !t[m[1] + '_{' + m[2] + '}']) t[m[1] + '_{' + m[2] + '}'] = t[k];
  }

  // Per-topic tweaks for single letters that mean something else by default.
  const SUB_WORDS = { x: 'x-component', y: 'y-component', z: 'z-component', max: 'maximum', min: 'minimum', avg: 'average', in: 'input', out: 'output', 0: 'initial', i: 'i-th', n: 'n-th', f: 'final', o: 'reference' };


  // From the NCEES FE Other Disciplines CBT specification (July 2020 onward): questions per topic and what is covered.
  const SPEC = {
    math: ['8–12', ['Analytic geometry and trigonometry', 'Differential equations', 'Numerical methods (algebraic equations, roots of equations, approximations, precision limits, convergence)', 'Linear algebra (matrix operations)', 'Single-variable calculus']],
    prob: ['6–9', ['Estimation (point, confidence intervals)', 'Expected value and expected error in decision making', 'Sample distributions and sizes (significance, hypothesis testing, non-normal distributions)', 'Goodness of fit (correlation coefficient, standard errors, R²)']],
    chem: ['5–8', ['Oxidation and reduction (reactions, corrosion control)', 'Acids and bases (pH, buffers)', 'Chemical reactions (stoichiometry, equilibrium, bioconversion)']],
    instr: ['4–6', ['Sensors (temperature, pressure, motion, pH, chemical constituents)', 'Data acquisition (logging, sampling rate and range, filtering, amplification, signal interface and processing, A/D, D/A, digital)', 'Logic diagrams']],
    ethics: ['5–8', ['Codes of ethics (identifying and solving ethical dilemmas)', 'Public protection issues (licensing boards)', 'Societal impacts (economic, sustainability, life-cycle analysis, environmental, public safety)']],
    safety: ['6–9', ['Industrial hygiene (carcinogens, toxicology, exposure limits, radiation exposure, biohazards, half-life)', 'Basic safety equipment (pressure-relief valves, emergency shutoffs, fire prevention and control, PPE)', 'Gas detection and monitoring (O₂, CO, CO₂, CH₄, H₂S, radon)', 'Electrical safety', 'Confined space entry and ventilation rates', 'Hazard communications (SDS, labeling, concentrations, fire ratings, safety equipment)']],
    econ: ['6–9', ['Time value of money (present, annual and future worth, rate of return)', 'Cost analysis (incremental, average, sunk, estimating)', 'Economic analyses (break-even, benefit-cost, optimal economic life)', 'Uncertainty (expected value and risk)', 'Project selection (unequal lives, lease/buy/make, depreciation, discounted cash flow, decision trees)']],
    statics: ['9–14', ['Vector analysis', 'Force systems (resultants, concurrent, distributed)', 'Force couple systems', 'Equilibrium of rigid bodies (support reactions)', 'Internal forces in rigid bodies (trusses, frames, machines)', 'Area properties (centroids, moments of inertia, radius of gyration, parallel axis theorem)', 'Static friction', 'Free-body diagrams', 'Weight and mass computations (slug, lbm, lbf, kg, N, ton, dyne, g, gc)']],
    dynamics: ['9–14', ['Particle and rigid-body kinematics', 'Linear motion (force, mass, acceleration)', 'Angular motion (torque, inertia, acceleration)', 'Mass moment of inertia', 'Impulse and momentum (linear, angular)', 'Work, energy and power', 'Dynamic friction', 'Vibrations (natural frequency)']],
    strength: ['9–14', ['Stress types (normal, shear)', 'Combined loading, principle of superposition', 'Stress and strain from axial, bending, torsion or transverse shear loads', 'Shear and moment diagrams', 'Analysis of beams, trusses, frames and columns', 'Loads and deformations (axial extension, torque and angle of twist, moment and rotation)', "Stress transformation and principal stresses, yielding and fracture criteria (Mohr's circle, maximum normal stress, Tresca, von Mises)", 'Material failure (Euler buckling, creep, fatigue, brittle fracture, stress concentration factors, factor of safety, allowable stress)']],
    materials: ['6–9', ['Physical properties (alloy phase diagrams, phase equilibrium, phase change)', 'Mechanical properties', 'Chemical properties', 'Thermal properties', 'Electrical properties', 'Material selection']],
    fluids: ['12–18', ['Fluid properties (Newtonian, non-Newtonian, liquids and gases)', 'Dimensionless numbers (Reynolds, Froude, Mach)', 'Laminar and turbulent flow', 'Fluid statics (hydrostatic head)', 'Energy, impulse and momentum equations (Bernoulli)', 'Pipe and duct flow and friction losses (pipes, valves, fittings)', "Open-channel flow (Manning's equation, drag)", 'Fluid transport systems (series and parallel)', 'Flow measurement (pitot tube, venturi meter, weir)', 'Turbomachinery (pumps, turbines, fans, compressors)', 'Ideal gas law (mixtures of nonreactive gases)', 'Real gas law (z factor)']],
    elec: ['6–9', ['Electrical fundamentals (charge, current, voltage, resistance, power, energy)', 'Current and voltage laws (Kirchhoff, Ohm)', 'AC and DC circuits (complex numbers, power factor, reactance and impedance, series, parallel, capacitance and inductance, RLC)', 'Measuring devices (voltmeter, ammeter, wattmeter)', 'Three-phase power (motor efficiency, balanced loads, power equation)']],
    thermo: ['9–14', ['Thermodynamic laws (first, second)', 'Thermodynamic equilibrium', 'Thermodynamic properties (entropy, enthalpy, heat capacity)', 'Thermodynamic processes (isothermal, adiabatic, reversible, irreversible)', 'Heat transfer (conduction, convection, radiation)', 'Mass and energy balances', 'Property and phase diagrams (T-s, P-h, P-v)', 'Combustion and combustion products (CO, CO₂, NOx, ash, particulates)', 'Psychrometrics (relative humidity, wet bulb)']]
  };

  window.ENG_DATA = { TOPICS, COMMON, SETS, GENERAL, VARS, SUB_WORDS, SPEC };
})();
