import type { PlanetContent } from '../types'

const content: PlanetContent = {
  id: 'dactylovox',
  language: 'en',
  title: 'DactyloVox — Accessible Gesture-to-Speech Communication',
  subtitle: 'A two-way communication system built around on-device hand tracking, few-shot learning and live speech captions.',
  intro: 'DactyloVox explores how machine learning can reduce communication barriers between Deaf and hearing people. Its signer-side pipeline tracks a hand locally, represents 21 landmarks as a 63-dimensional feature vector, classifies a taught static sign with a few-shot k-nearest-neighbours model, and turns confirmed words into a sentence. In the other direction, speech recognition produces captions and contextual replies. This planet studies the real architecture and its current limits: the documented starter model recognises static hand shapes, not full dynamic sign language.',
  chapters: [
    { id:'problem', title:'The communication problem and system boundary', kind:'fundamentals', blocks:[
      {t:'p',text:'The application is a two-way assistive communication interface, not a face-recognition product. One participant can communicate through signs while the other speaks; the system presents large captions, editable sentence previews and spoken output.'},
      {t:'list',items:['Signer path: camera → hand landmarks → features → sign classifier → confirmation → words → sentence builder → speech.','Hearing path: microphone → browser speech recognition or Whisper fallback → live captions → suggested replies.','Two-device rooms exchange text messages and captions. Camera frames and hand landmarks are processed on the signer device.']},
      {t:'note',kind:'info',title:'Scope matters',text:'The current documented model handles one-hand static poses. A sequence model for motion signs, two-hand recognition and a community-validated Pakistan Sign Language dataset are roadmap items, not completed capabilities.'}
    ]},
    { id:'landmarks', title:'Landmarks and feature engineering', kind:'concepts', blocks:[
      {t:'p',text:'MediaPipe returns 21 hand landmarks. Each landmark contributes x, y and z coordinates, giving 21 × 3 = 63 scalar inputs before any additional derived features. The implementation describes wrist-centred, palm-scaled and roll-normalised features.'},
      {t:'eq',tex:'\\mathbf{x} = (x_1,y_1,z_1,\\ldots,x_{21},y_{21},z_{21}) \\in \\mathbb{R}^{63}'},
      {t:'example',title:'Feature dimensionality',problem:'How many scalar coordinates describe one tracked hand?',given:['21 landmarks','3 coordinates per landmark'],formula:'21 × 3 = 63',steps:['Count one x, y and z coordinate for each landmark.','Multiply 21 landmarks by 3 coordinates.'],answer:'63 scalar values per hand frame.',interpretation:'The feature vector is a compact geometric representation, not a raw image. Coordinate normalisation aims to reduce nuisance variation from position, scale and hand rotation.'},
      {t:'table',caption:'Feature transformation stages',head:['Stage','Operation','Purpose'],rows:[['Landmark extraction','21 points × (x,y,z)','Locate hand geometry'],['Wrist centring','Subtract wrist coordinates','Reduce dependence on image position'],['Palm scaling','Divide by a palm-size reference','Reduce hand-size variation'],['Roll normalisation','Rotate to a canonical orientation','Reduce in-plane rotation variation']]}
    ]},
    { id:'few-shot', title:'Few-shot sign learning and k-NN', kind:'math', blocks:[
      {t:'p',text:'The repository documents a personalised teaching flow: a short countdown followed by 30 samples for a new sign. The samples are kept in the user’s browser. A k-NN classifier compares a query feature vector with labelled examples and predicts from the nearest neighbours.'},
      {t:'eq',tex:'d(\\mathbf{x},\\mathbf{x}_i)=\\sqrt{\\sum_{j=1}^{63}(x_j-x_{ij})^2} \\qquad \\hat{y}=\\operatorname{mode}\\{y_i:i\\in N_k(\\mathbf{x})\\}'},
      {t:'p',text:'The choice of k controls the neighbourhood size. Small k is sensitive to noisy examples; larger k smooths predictions but can blur distinctions between similar signs. Feature scaling and consistent preprocessing are essential because distance is meaningful only relative to the feature representation.'},
      {t:'note',kind:'warn',title:'Do not overstate the benchmark',text:'The README reports about 99% held-out accuracy for a synthetic parametric hand dataset. This is synthetic evaluation, not measured real-camera accuracy. Real hands vary, so users may need to teach or re-teach signs.'}
    ]},
    { id:'pipeline', title:'From a recognised sign to a conversation', kind:'advanced', blocks:[
      {t:'list',ordered:true,items:['Capture a hand frame and estimate landmarks locally.','Transform landmarks into a wrist-centred, palm-scaled, roll-normalised feature vector.','Classify the feature vector with the few-shot k-NN model; use a rule fallback when needed.','Hold a candidate prediction for the documented 0.4-second confirmation interval.','Accumulate confirmed words and let the signer edit, send or cancel the sentence preview.','Optionally polish short word sequences into natural sentences through the API; speak the result with a neural or browser voice.','In the reverse direction, transcribe speech into captions and offer contextual quick replies.']},
      {t:'eq',tex:'\\text{video frame} \\to \\mathbb{R}^{63} \\to \\text{k-NN} \\to \\text{confirmed token} \\to \\text{sentence} \\to \\text{speech}'},
      {t:'p',text:'The 0.4-second hold-to-confirm interaction is a human-in-the-loop safeguard: it gives the signer a chance to reject an unstable prediction before it becomes part of a message.'}
    ]},
    { id:'evaluation', title:'Dataset, validation and honest evaluation', kind:'applications', blocks:[
      {t:'table',caption:'Documented starter data',head:['Property','Repository description'],rows:[['Signs','14 starter signs'],['Samples','840 synthetic samples (14 × 60)'],['Generation','Parametric 21-point hand model with pose variation and noise'],['Personalisation','30 captured examples in the teach flow'],['Reported result','Approximately 99% held-out synthetic accuracy'],['Real-camera benchmark','Not reported in the README'] ]},
      {t:'p',text:'A defensible evaluation should separate people and recording sessions where possible, keep an untouched test set, and report per-sign precision, recall, confusion patterns and confidence behaviour. Synthetic and real-camera results must be reported separately.'},
      {t:'list',items:['Test across lighting, camera distance, background, hand orientation and device quality.','Measure false activations and missed signs, not accuracy alone.','Check whether personalised samples from the same person leak into evaluation.','Run usability studies with Deaf signers and qualified language/community partners before making accessibility claims.']},
      {t:'note',kind:'warn',title:'Language limitation',text:'A set of static hand poses is not a complete sign language. Real sign languages use movement, two hands, facial grammar, spatial structure and community-specific conventions.'}
    ]},
    { id:'privacy', title:'Privacy, rooms and deployment', kind:'advanced', blocks:[
      {t:'p',text:'The project describes hand tracking as on-device: video and hand landmarks are not uploaded. In two-person rooms, short text messages, words, captions and replies are exchanged. Room text is stored for up to 12 hours according to the README and can be deleted earlier by participants.'},
      {t:'table',caption:'Data-flow boundaries',head:['Data','Documented handling'],rows:[['Camera frames','Processed on-device for hand tracking; not uploaded by DactyloVox'],['Hand landmarks/features','Processed locally for gesture recognition'],['Room messages/captions','Text exchanged through the room API and stored temporarily'],['Speech audio','Browser speech service where available; Groq Whisper fallback may send audio for transcription'],['Personal taught signs','Stored in the user’s browser; export/import supported'] ]},
      {t:'p',text:'The optional room backend uses a pooled Neon PostgreSQL connection. The API can use Groq for sentence polishing, smart replies, coaching and Whisper fallback, while rule-based/browser fallbacks preserve basic operation when those services are unavailable.'},
      {t:'note',kind:'info',title:'Deployment is not the same as validation',text:'Automated tests cover important room and fallback behaviour, but the README states that the new two-phone interface still needs usability testing with Deaf users and native review of Urdu strings.'}
    ]},
    { id:'roadmap', title:'Research directions and engineering trade-offs', kind:'practice', blocks:[
      {t:'list',items:['Temporal recognition: model sequences of landmark frames with an LSTM, temporal convolution or transformer.','Two-hand interaction: represent both hands and their relative geometry.','Community-led data: build a consent-based Pakistan Sign Language dataset with Deaf signers and interpreters.','Robustness: evaluate domain shift across cameras, lighting, skin/background contrast and signing styles.','On-device deployment: balance model size, latency, battery use and privacy.','Accessibility: test visual hierarchy, captions, vibration, reduced motion and user control with participants.']},
      {t:'p',text:'The central research question is not simply whether a classifier can recognise a pose. It is whether a complete communication interaction is understandable, reliable, respectful and useful under real conditions.'},
      {t:'quiz',items:[
        {q:'How many scalar coordinates are produced by 21 hand landmarks with x, y and z values?',options:['21','42','63','84'],correct:2,why:'Each of the 21 landmarks contributes three coordinates, so 21 × 3 = 63.'},
        {q:'Why should the feature vector be wrist-centred and palm-scaled before distance-based classification?',options:['To remove every source of measurement noise','To reduce changes caused by hand position and apparent size','To increase the number of classes automatically','To convert a static pose into a motion sequence'],correct:1,why:'Translation and scale normalisation reduce nuisance variation, making distances more comparable. They do not solve every source of variation.'},
        {q:'What does a k-NN classifier use to predict a taught sign?',options:['The majority label among the k nearest labelled examples','The largest coordinate in the feature vector','A fixed neural-network output layer','The average colour of the camera frame'],correct:0,why:'For classification, k-NN predicts the most common class among the selected nearest labelled examples.'}
      ]},
      {t:'exercises',items:[
        {q:'A hand representation contains 21 landmarks and three coordinates per landmark. Calculate the feature-vector dimension.',level:'basic',hint:'Multiply the number of landmarks by the coordinates per landmark.',answer:'21 × 3 = 63 scalar features.',value:63,tol:0},
        {q:'For k = 5, the nearest labelled examples have labels Hello, Hello, Please, Hello and Thanks. Which label is predicted by unweighted majority vote?',level:'intermediate',hint:'Count how often each label appears among the five neighbours.',answer:'Hello, because it appears three times and is the majority label.',value:3,tol:0}
      ]}
    ]},
    { id:'interactive-lab', title:'Interactive k-NN teaching lab', kind:'lab', blocks:[
      {t:'p',text:'Use the interactive lab attached to this planet to change k, the number of teaching examples and the query feature coordinates. Observe how the selected neighbourhood changes the predicted class. Treat the plotted points as a two-dimensional teaching projection of the much larger 63-feature representation, not as the production model input.'},
      {t:'lab'}
    ]}
  ]
}
export default content
