/* Sample Engineering cards and a sample quiz, written in advance so the features can be tried
   straight away. They are clearly marked "Sample" and can be deleted like any other card. */
(function () {
  const A = rows => '\\begin{align}' + rows.map(r => r[0] + ' & ' + r[1]).join('\\\\ ') + '\\end{align}';
  window.ENG_SAMPLE = {
    cards: [
      { key: 'newton', topic: 'dynamics', title: 'Newton’s second law (sample)', blocks: [
        { kind: 'eq', heading: 'Equation', latex: A([['\\sum F', '=ma']]) },
        { kind: 'eq', heading: 'Worked example: weight of a 10 kg mass', latex: A([['W', '=mg'], ['', '=\\left(10\\right)\\left(9.81\\right)'], ['', '=98.1\\,\\mathrm{N}']]) },
        { kind: 'text', heading: 'Notes', body: '- Sum ALL forces on the free-body diagram first\n- In USCS: $F = \\frac{ma}{g_c}$ with $g_c = 32.2$' }] },
      { key: 'bernoulli', topic: 'fluids', title: 'Bernoulli equation (sample)', blocks: [
        { kind: 'eq', heading: 'Energy equation (no losses, no pump)', latex: A([['\\frac{P_1}{\\gamma}+\\frac{V_1^2}{2g}+z_1', '=\\frac{P_2}{\\gamma}+\\frac{V_2^2}{2g}+z_2']]) },
        { kind: 'eq', heading: 'Continuity', latex: A([['Q', '=A_1V_1'], ['', '=A_2V_2']]) },
        { kind: 'text', heading: 'Notes', body: 'Steady, incompressible, frictionless flow along a streamline. Add $h_f$ on the right side for friction losses.' }] },
      { key: 'axial', topic: 'strength', title: 'Axial stress and deformation (sample)', blocks: [
        { kind: 'eq', heading: 'Equations', latex: A([['\\sigma', '=\\frac{P}{A}'], ['\\delta', '=\\frac{PL}{AE}']]) },
        { kind: 'text', heading: 'Notes', body: '- Tension positive, compression negative\n- Keep units consistent: N, m, Pa' }] },
      { key: 'pw', topic: 'econ', title: 'Present worth of a single future amount (sample)', blocks: [
        { kind: 'eq', heading: 'Equation', latex: A([['P', '=F\\left(1+i\\right)^{-n}'], ['', '=F\\left(P/F,\\,i\\%,\\,n\\right)']]) },
        { kind: 'text', heading: 'Notes', body: 'Use the factor tables in the FE Reference Handbook, or the formula.' }] }
    ],
    questions: [
      { type: 'mc', src: ['newton', 0], stem: 'Which expression gives the weight of a mass \\(m\\)?', options: ['\\(W = \\frac{m}{g}\\)', '\\(W = mg\\)', '\\(W = \\frac{g}{m}\\)', '\\(W = m + g\\)'], answer: [1], rationale: 'Weight is a force: \\(W = mg\\).' },
      { type: 'num', src: ['newton', 1], stem: 'What is the weight of a \\(25\\,\\mathrm{kg}\\) mass? Use \\(g = 9.81\\,\\mathrm{m/s^2}\\).', answer: 245.25, unit: 'N', tolerance: 1, rationale: '\\(W = mg = (25)(9.81) = 245.25\\,\\mathrm{N}\\)' },
      { type: 'num', src: ['axial', 0], stem: 'A bar with area \\(A = 0.002\\,\\mathrm{m^2}\\) carries \\(P = 50\\,\\mathrm{kN}\\). What is the normal stress in MPa?', answer: 25, unit: 'MPa', tolerance: 1, rationale: '\\(\\sigma = \\frac{P}{A} = \\frac{50{,}000}{0.002} = 25 \\times 10^{6}\\,\\mathrm{Pa} = 25\\,\\mathrm{MPa}\\)' },
      { type: 'sata', src: ['bernoulli', 0], stem: 'Which assumptions does the Bernoulli equation on the card need? Select all that apply.', options: ['Steady flow', 'Incompressible fluid', 'Large friction losses', 'Flow along a streamline', 'A pump adds energy'], answer: [0, 1, 3], rationale: 'The card says steady, incompressible, frictionless flow along a streamline.' },
      { type: 'num', src: ['pw', 0], stem: 'What is the present worth of \\(\\$10{,}000\\) received in 5 years at \\(i = 8\\%\\)?', answer: 6805.83, unit: '$', tolerance: 1, rationale: '\\(P = F(1+i)^{-n} = 10{,}000(1.08)^{-5} = \\$6{,}805.83\\)' }
    ]
  };
})();
