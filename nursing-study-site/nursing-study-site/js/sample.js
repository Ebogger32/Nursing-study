/* Sample content for trying the quiz flow without an API key.
   These questions were written in advance for testing. They are NOT generated
   from the user's notes, and the UI labels them that way everywhere. */
window.SAMPLE = {
  className: 'Sample class (for testing quizzes)',
  cards: [
    { key: 'hf', title: 'Heart failure (sample)', tags: ['sample', 'cardiac'], sections: [
      { key: 'sx', type: 'Symptoms', heading: 'Symptoms', body: '- Dyspnea, orthopnea\n- Crackles in the lungs\n- Peripheral edema\n- Fatigue\n- Rapid weight gain', x: 0, y: 0, w: 48, h: 190 },
      { key: 'ni', type: 'Nursing interventions', heading: 'Nursing interventions', body: '- Daily weight: same time, same scale, same clothing\n- Monitor intake and output\n- Elevate head of bed for dyspnea\n- Assess lung sounds and edema', x: 52, y: 0, w: 48, h: 190 },
      { key: 'pt', type: 'Patient teaching', heading: 'Patient teaching', body: '- Weigh every morning after voiding, before breakfast\n- Report a gain of 2–3 lb in a day or 5 lb in a week\n- Limit sodium as prescribed', x: 0, y: 206, w: 100, h: 150 }
    ]},
    { key: 'hk', title: 'Hypokalemia (sample)', tags: ['sample', 'electrolytes'], sections: [
      { key: 'lab', type: 'Labs and diagnostics', heading: 'Labs and diagnostics', body: '- Serum potassium below 3.5 mEq/L\n- ECG: flattened T waves, U waves', x: 0, y: 0, w: 48, h: 150 },
      { key: 'rf', type: 'Risk factors', heading: 'Risk factors', body: '- Loop and thiazide diuretics\n- Vomiting, NG suction, diarrhea', x: 52, y: 0, w: 48, h: 150 },
      { key: 'med', type: 'Medications', heading: 'Medications', body: '- IV potassium is never given IV push\n- Always diluted and given by infusion pump', x: 0, y: 166, w: 100, h: 120 }
    ]},
    { key: 'dg', title: 'Digoxin (sample)', tags: ['sample', 'cardiac', 'pharm'], sections: [
      { key: 'med', type: 'Medications', heading: 'Before giving', body: '- Take the apical pulse for one full minute\n- Hold and notify the provider if below 60/min (or per order)', x: 0, y: 0, w: 48, h: 150 },
      { key: 'tox', type: 'Custom', heading: 'Toxicity signs', body: '- Nausea, vomiting, anorexia\n- Visual changes: blurred vision, yellow-green halos\n- Low potassium raises toxicity risk', x: 52, y: 0, w: 48, h: 150 }
    ]}
  ],
  questions: [
    { type: 'mc', stem: 'A client with heart failure is being taught to monitor weight at home. Which instruction is correct?',
      options: ['Weigh once a week on any scale', 'Weigh every morning after voiding, before breakfast', 'Weigh only when ankles look swollen', 'Weigh in the evening after dinner'],
      answer: [1], rationale: 'The card says to weigh every morning after voiding and before breakfast, on the same scale, so day-to-day changes reflect fluid rather than meals or clothing.', src: ['hf', 'pt'] },
    { type: 'sata', stem: 'Which findings on the heart failure card are listed as symptoms? Select all that apply.',
      options: ['Crackles in the lungs', 'Peripheral edema', 'Bradycardia', 'Orthopnea', 'Rapid weight gain'],
      answer: [0, 1, 3, 4], rationale: 'Crackles, peripheral edema, orthopnea and rapid weight gain are listed under Symptoms. Bradycardia is not on the card.', src: ['hf', 'sx'] },
    { type: 'mc', stem: 'Which serum potassium value fits the definition of hypokalemia on the card?',
      options: ['3.2 mEq/L', '3.8 mEq/L', '4.5 mEq/L', '5.4 mEq/L'],
      answer: [0], rationale: 'The card defines hypokalemia as serum potassium below 3.5 mEq/L. Only 3.2 mEq/L is below that.', src: ['hk', 'lab'] },
    { type: 'sata', stem: 'Which are listed as risk factors for hypokalemia? Select all that apply.',
      options: ['Loop diuretics', 'Vomiting', 'NG suction', 'Potassium-sparing diuretics'],
      answer: [0, 1, 2], rationale: 'Loop and thiazide diuretics, vomiting, NG suction and diarrhea are on the card. Potassium-sparing diuretics are not listed.', src: ['hk', 'rf'] },
    { type: 'mc', stem: 'How does the card say IV potassium must never be given?',
      options: ['By infusion pump', 'Diluted', 'IV push', 'Through a central line'],
      answer: [2], rationale: 'The Medications section says IV potassium is never given IV push; it is diluted and given by infusion pump.', src: ['hk', 'med'] },
    { type: 'mc', stem: 'Before giving digoxin, the nurse counts an apical pulse of 54/min. According to the card, what should the nurse do?',
      options: ['Give the dose and recheck in an hour', 'Hold the dose and notify the provider', 'Give half the dose', 'Recount the radial pulse for 15 seconds'],
      answer: [1], rationale: 'The card says to take the apical pulse for a full minute and hold the dose and notify the provider if it is below 60/min, unless orders say otherwise.', src: ['dg', 'med'] },
    { type: 'sata', stem: 'Which are listed as signs of digoxin toxicity? Select all that apply.',
      options: ['Nausea', 'Yellow-green halos', 'Anorexia', 'Hyperactivity'],
      answer: [0, 1, 2], rationale: 'Nausea, anorexia and visual changes such as yellow-green halos are listed under Toxicity signs. Hyperactivity is not on the card.', src: ['dg', 'tox'] },
    { type: 'mc', stem: 'Which electrolyte imbalance does the card say raises the risk of digoxin toxicity?',
      options: ['High sodium', 'Low potassium', 'High calcium', 'Low magnesium'],
      answer: [1], rationale: 'The Toxicity signs section says low potassium raises toxicity risk. The other options are not mentioned on the card.', src: ['dg', 'tox'] },
    { type: 'fib', stem: 'Before giving digoxin, take the ___ pulse for one full minute.',
      blanks: [['apical']], rationale: 'The card says to take the apical pulse for one full minute before giving digoxin.', src: ['dg', 'med'] },
    { type: 'fib', stem: 'Hypokalemia is a serum ___ below ___ mEq/L.',
      blanks: [['potassium', 'K', 'K+'], ['3.5']], rationale: 'The Labs and diagnostics section defines hypokalemia as serum potassium below 3.5 mEq/L.', src: ['hk', 'lab'] },
    { type: 'fib', stem: 'IV potassium is never given IV ___; it is ___ and given by infusion ___.',
      blanks: [['push'], ['diluted'], ['pump']], rationale: 'The Medications section says IV potassium is never given IV push and is always diluted and given by infusion pump.', src: ['hk', 'med'] }
  ]
};
