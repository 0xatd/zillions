// Estimated from the shoreline in clip 10 (+0/+8/+24s); endpoints are not
// recovered WC3 tile coordinates. v increases south; island opens to mainland.
export const ISLAND_SHORE = [
 [.277,.036],[.280,.027],[.286,.019],[.300,.013],[.315,.010],
 [.331,.009],[.347,.010],[.366,.013],[.381,.020],[.392,.029],
 [.397,.039],[.395,.049],[.389,.058],[.379,.064],[.364,.070],
 [.348,.073],[.338,.076],[.332,.078],[.323,.077],[.314,.074],
 [.301,.071],[.290,.065],[.282,.057],[.277,.048],
];
export const ISLAND_GROVE = [
 [.334,.018],[.342,.015],[.350,.017],[.355,.018],[.362,.025],
 [.366,.030],[.364,.035],[.368,.040],[.362,.040],[.358,.037],
 [.353,.039],[.346,.036],[.339,.036],[.340,.032],[.334,.031],[.331,.025],
];
// Only inside the compact filmed bay. Stop before any mainland / west coast.
export const inIslandWindow=(u,v)=>v>=.003&&v<=.080&&u>=.270&&u<=.414;
