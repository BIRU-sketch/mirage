// Landmarks measured separately on each 200-unit reference square. These
// are fictional faces. In order: eye midpoint (x, y), pupil spacing, lips,
// chin and the face width relative to the base head.
export const landmarks=[
  [102,85,50,140,177,.98], [101,82,56,135,183,1.04], [102,84,52,139,181,1.05],
  [104,83,49,134,172,1.06],[102,84,50,134,170,.98], [102,83,49,137,173,1.01],
  [102,85,50,139,175,.966],[102,82,54,136,177,.99], [102,85,51,140,173,1.025],
  [103,73,60,135,181,.967],[100,73,60,132,181,1.039],[103,73,62,135,189,1.025],
  [103,80,58,140,182,1.083],[103,75,58,136,179,1.013],[105,79,59,138,181,.973],
  [106,77,65,139,179,1.08],[102,74,63,132,185,1.076],[106,79,62,141,187,1.016],
]
// The face geometry uses a shared inverse projection. Register each iris
// exactly, then adjust the lower face independently of the eye-to-lip span.
export const eyeFit=new Float32Array(landmarks.flatMap(([x,y,pupil,lip])=>[
  x/200,y/200,pupil/(200*.064*3.48),(lip-y)/(200*.078*3.41)
]))
export const headShape=new Float32Array(landmarks.flatMap(([,y,,lip,chin,width])=>[
  (chin-lip)/(200*.05*3.41),width,Math.min(1.03,Math.max(.962,(chin-y)/100)),0
]))
