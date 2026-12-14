import * as THREE from 'three';
import { contactTint } from './finish.js';
import { joint, mix, sides, TAU, workshop } from './sculpt.js';

const clamp = THREE.MathUtils.clamp;
export function ease(a, b, v) {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

const contactTime = .49;
const downAxis = new THREE.Vector3(0, -1, 0);
const along = new THREE.Vector3(), bend = new THREE.Vector3(), offset = new THREE.Vector3();

// Two rigid links with a pole that specifies the direction of the bend.
// The ankle or the grip is the goal, so neither the supporting foot nor
// a hand on a shared prop slides as the chest turns.
function chain(upper, lower, end, lengthA, lengthB, pole) {
  along.subVectors(end.position, upper.position);
  const distance = Math.max(.01, along.length());
  along.multiplyScalar(1 / distance);
  bend.copy(pole).addScaledVector(along, -pole.dot(along)).normalize();
  const run = clamp((lengthA*lengthA - lengthB*lengthB + distance*distance) / (2 * distance),
    .05, distance - .02);
  const reach = Math.max(lengthA, distance * lengthA / (lengthA + lengthB));
  const height = Math.sqrt(Math.max(0, reach*reach - run*run));
  lower.position.copy(upper.position).addScaledVector(along, run).addScaledVector(bend, height);
  offset.subVectors(lower.position, upper.position);
  upper.scale.y = offset.length() / lengthA;
  upper.quaternion.setFromUnitVectors(downAxis, offset.normalize());
  offset.subVectors(end.position, lower.position);
  lower.scale.y = offset.length() / lengthB;
  lower.quaternion.setFromUnitVectors(downAxis, offset.normalize());
}

export function reach(hand, x, y, z, rx = 0, ry = 0, rz = 0) {
  hand.position.set(x, y, z);
  hand.rotation.set(rx, ry, rz, 'YXZ');
}

// Blend a gesture into the live grip before solving the elbow. Both
// endpoints use the same local angles as reach().
export function guide(hand, amount, x, y, z, rx, ry, rz) {
  const p = hand.position, r = hand.rotation;
  reach(hand, mix(p.x,x,amount), mix(p.y,y,amount), mix(p.z,z,amount),
    mix(r.x,rx,amount), mix(r.y,ry,amount), mix(r.z,rz,amount));
}

// Collect the underside in the ankle's frame. Rooted toes, cloven hooves
// and heavy boots have different heels and cannot share a fixed radius.
function soleProfile(layers, ankle) {
  const sole=[];
  for (const { points } of [layers.cloth,layers.metal]) {
    for(let i=0; i<points.length; i+=3) {
      if(points[i+1] < -ankle*.5) sole.push(points[i+1],points[i+2]);
    }
  }
  return sole;
}

// Roll around the current contact patch. Translating the ankle along the
// foot's own axis keeps the heel or toe fixed in space through the roll.
function footContact(foot, sole, pitch, yaw) {
  if(!sole.length) return;
  const c=Math.cos(pitch), s=Math.sin(pitch);
  let min=Infinity, slide=0;
  for(let i=0;i<sole.length;i+=2) {
    const y=sole[i], z=sole[i+1];
    const ground=y*c-z*s;
    if(ground>=min)continue;
    min=ground;
    slide=z*(1-c)-y*s;
  }
  foot.position.x+=slide*Math.sin(yaw);
  foot.position.y-=min;
  foot.position.z+=slide*Math.cos(yaw);
}

// Preserve the visible pose at a knockout. The finisher can land
// mid-stride, during a channel or at full extension on a heavy swing.
// This capture is opt-in so independent pose samples remain stateless.
function captureJoints(root) {
  const joints=[];
  root.traverse(part=>{
    if(part===root || !part.isGroup) return;
    joints.push({
      part, origin:part.position.clone(),
      turn:part.quaternion.clone(), size:part.scale.clone(),
    });
  });
  return weight=>{
    for (const {part,origin,turn,size} of joints) {
      part.position.lerp(origin,weight);
      part.quaternion.slerp(turn,weight);
      part.scale.lerp(size,weight);
    }
  };
}

const turnTo = new THREE.Quaternion();
function reconnect(start, end, length) {
  along.copy(downAxis).applyQuaternion(start.quaternion);
  offset.subVectors(end.position,start.position);
  start.scale.y = offset.length()/length;
  turnTo.setFromUnitVectors(along,offset.normalize());
  start.quaternion.premultiply(turnTo);
}

// Local bind pose. Shoulder and neck heights are relative to the waist.
// Left and right are anatomical, with +Z forward on the playing field.
export function figure(key, foe, shape = {}) {
  const build = {
    hip: .89, shoulder: .48, span: .305, neck: .812, stance: .155,
    thigh: .41, shin: .41, ankle: .12, upper: .355, fore: .348,
    step: .443, scale: 1.105, ...shape,
  };
  const node = new THREE.Group();
  node.name = 'asset_root';
  node.scale.setScalar(build.scale);
  const { paint, bind } = workshop(node);
  const pelvis = joint(node, 'pelvis');
  const body = joint(node, 'body');
  const head = joint(body, 'head', 0, build.neck, .027);
  const [right, left] = sides.map(s => {
    const tag = s > 0 ? '_l' : '_r';
    return {
      s,
      arm: joint(node, 'arm' + tag), fore: joint(node, 'forearm' + tag), hand: joint(node, 'hand' + tag),
      thigh: joint(node, 'leg' + tag), shin: joint(node, 'shin' + tag), foot: joint(node, 'foot' + tag),
      elbow: new THREE.Vector3(), knee: new THREE.Vector3(),
    };
  });
  const limbs = { armL: left.arm, armR: right.arm, legL: left.thigh, legR: right.thigh };
  const livery = foe
    ? { flag: 0xc82e4d, lining: 0x771d42, gem: 0xff8b82 }
    : { flag: 0x109995, lining: 0x104964, gem: 0x66ffdd };
  const before = [], after = [], afterBlend = [];
  const rig = { key, node, build, paint, pelvis, body, head, right, left, limbs,
    pair: [right, left], before, after, afterBlend, livery };
  rig.finish = () => {
    for (const part of rig.pair) part.sole = soleProfile(paint(part.foot), build.ankle);
    const deform = bind();
    let from;
    function pose(input = {}) {
      const q = motion(input);
      q.fromLastPose = !!input.fromLastPose;
      const retain = input.fromLastPose && q.down > 0 ? 1-ease(0,.247,q.down) : 0;
      if (!retain) from = null;
      else if (!from) from = captureJoints(node);
      stance(rig, q);
      for (const move of before) move(q);
      poseLimbs(rig, q);
      for (const follow of after) follow(q);
      if (from) {
        from(retain);
        for (const { arm,fore,hand,thigh,shin,foot } of rig.pair) {
          reconnect(arm,fore,build.upper);
          reconnect(fore,hand,build.fore);
          reconnect(thigh,shin,build.thigh);
          reconnect(shin,foot,build.shin);
        }
        // Short links such as silk and bowstrings must meet their ends
        // again after the captured rotations have been blended.
        for (const attach of afterBlend) attach();
      }
      deform();
    }
    pose();
    contactTint(node);
    const strideLength = 2 * build.step * build.scale / contactTime;
    return { node, limbs, kind: 'briarford', pose, strideLength };
  };
  return rig;
}

function motion({ time = 0, phase = time * 1.78, move = 0, charge = 0, recovery = 0, attackWeight = 1,
  cast = 0, hit = 0, down = 0, triumph = 0, skill = '', bank = 0, reduced = false, channel = 0,
  heat = 0, threads = 0, sharp = false, sightUp = 0, shroud = 0, ambush = false, soul = 0, essence = 0, brewHits = 0, fault = false, might = false, victories = 0 } = {}) {
  const motion = reduced ? .29 : 1;
  const life = 1 - ease(0, .6, down);
  const step = move * life * (reduced ? .56 : 1);
  const walk = Math.sin(TAU * phase) * step;
  const breath = Math.sin(time * 2.9) * (1 - step) * motion * life;
  const hurt = ease(0, .71, hit) * (1 - ease(.71, 1.04, hit)) * motion;
  const castAge = 1 - cast;
  const spell = ease(0, .24, castAge) * ease(1, .43, castAge) * (reduced ? .46 : 1);
  const surge = Math.sin(Math.PI * ease(.18, .72, castAge)) * spell;
  const weight = (1 - spell) * life * (reduced ? .54 : 1) * attackWeight;
  const draw = ease(0, .85, charge) * weight;
  const hold = ease(.06, .88, recovery) * weight;
  const loose = Math.sin(Math.PI * ease(.99, .23, recovery)) * weight;
  // A melee strike crosses its target at the simulation's release tick.
  const approach = ease(.61, 1, charge);
  const wind = ease(0, .56, charge) * (1 - approach) * weight;
  const strike = (approach + ease(.04, .85, recovery)) * weight;
  // Heavy swings pass through the mark early, leaving a longer interval to
  // catch the weight of the weapon and return it to a ready position.
  const follow = ease(1, .693, recovery) * ease(.012, .693, recovery) * weight;
  // A held salute has a still endpoint for reduced motion. Defeat always
  // takes priority, including the first frame of the captured fall.
  triumph = down || !triumph ? 0 : reduced ? 1 : clamp(triumph,0,1);
  return { time, phase, step, walk, breath, hurt, bank: bank * motion, skill, cast, spell, surge, recovery, triumph,
    motion, reduced, weight, charge, draw, hold, loose, wind, strike, follow, down, channel: channel * weight, heat, threads, sharp, sightUp, shroud, ambush, soul, essence, brewHits, fault, might, victories };
}

function stance({ body, pelvis, head, build, pair }, q) {
  const { step, walk, phase, breath, hurt, motion, bank } = q;
  const bounce = step * (-.036 * Math.cos(2 * TAU * phase - .43) - .029);
  const sway = Math.sin(q.time * 1.58) * motion * (1 - step);
  pelvis.position.set(.038 * walk + .012 * sway, build.hip + bounce + .012 * breath, -.04 * hurt);
  pelvis.rotation.set(0, -.115 * step * Math.cos(TAU * phase), -.044 * walk);
  body.position.copy(pelvis.position);
  body.rotation.set(.188 * step - .23 * hurt - .02 * breath,
    .17 * step * Math.cos(TAU * phase) + .043 * sway, -.08 * walk - bank + .1 * hurt);
  head.rotation.set(-.065 - .128 * step + .16 * hurt + .026 * breath,
    -.68 * body.rotation.y + .072 * sway, -.6 * body.rotation.z);
  for (const { s, foot, knee, hand, elbow, sole } of pair) {
    const contact = (phase + (s > 0 ? 0 : .5)) % 1;
    const swing = clamp((contact-contactTime) / (1-contactTime),0,1);
    const lift = Math.sin(Math.PI*swing)**1.28;
    // Match the backward ground velocity at both ends of the free swing.
    // A slight overshoot lets the knee gather before the next heel strike.
    const arc = swing*(1-swing)*(1-2*swing);
    const stride = contact <= contactTime ? 1-2*contact/contactTime
      : 2*(ease(0,1,swing) - arc*(1-contactTime)/contactTime)-1;
    const heel = 1-ease(0,.108,contact)+ease(.896,1,contact);
    const toe = ease(.354,contactTime,contact)*ease(.681,contactTime,contact);
    const pitch = (.314*toe-.149*heel+lift*(.31-.414*swing))*step;
    const yaw = s*mix(.27,.08,step);
    foot.position.set(s * (build.stance + mix(.066, 0, step)),
      (sole.length ? 0 : build.ankle) + lift * .176 * step,
      mix(s * .128, stride * build.step, step));
    foot.rotation.set(pitch, yaw, 0);
    footContact(foot, sole, pitch, yaw);
    knee.set(s * .224, 0, 1);
    elbow.set(s * .59, -.89, -.62);
    reach(hand, s * (build.span + .135), build.hip + .05 + .116 * walk * s, .267 - s * walk * .21, -.22, s * .2, s * .09);
  }
}

function poseLimbs(rig, q) {
  const { body, head, pelvis, build, pair }=rig;
  if (q.down) {
    // The knees give first. Turn the grips on the way down so long props
    // can settle beside the body before its weight reaches the shoulder.
    const knee = ease(.06, .51, q.down);
    const open = ease(.19, .59, q.down);
    const fall = ease(.41, .843, q.down);
    const bounce = ease(.804, .9, q.down) * ease(1, .9, q.down);
    const seat = build.seat ?? .381;
    const drop = mix(build.hip - .321 * knee, seat, fall) + .056 * bounce;
    pelvis.position.set(.046 * knee, drop, -.12 * knee - .023 * fall);
    pelvis.rotation.set(-.571 * knee - 1.083 * fall, 0, .041 * knee);
    body.position.copy(pelvis.position);
    body.rotation.set(.229 * knee - 1.727 * fall - .139 * Math.sin(3 * Math.PI * q.down) * (1-fall)
      + .086 * bounce, -.126 * knee, .122 * fall);
    head.rotation.x = .366 * knee - .208 * fall;
    head.rotation.y = -.422 * fall;
    for (const { s, foot, hand, elbow, rest } of pair) {
      foot.position.z += knee * (s > 0 ? .224 : .116) + fall * (s > 0 ? .135 : .459);
      foot.position.y += .059 * fall;
      foot.rotation.x = -.52 * fall;
      const t = .213 * knee + .787 * fall;
      hand.position.x = mix(hand.position.x, s * (rest?.width ?? .883), open);
      hand.position.y = mix(hand.position.y, rest?.height ?? .172, t) + .059 * bounce;
      hand.position.z = mix(hand.position.z, rest?.depth ?? -.523, fall);
      hand.rotation.set(mix(hand.rotation.x, rest?.x ?? -1.549, open),
        mix(hand.rotation.y, rest?.y ?? -.37 * s, open), mix(hand.rotation.z, rest?.z ?? 0, open));
      elbow.y = mix(elbow.y, .112, fall);
    }
    // Individual collapses can interrupt the fall with a catch or a
    // stagger. Solve both hands and feet against the altered shoulders.
    rig.collapse?.(rig,q.down);
  }
  for (const limb of pair) {
    const { s, arm, fore, hand, elbow, thigh, shin, foot, knee } = limb;
    arm.position.set(s * build.span, build.shoulder, 0).applyQuaternion(body.quaternion).add(body.position);
    thigh.position.set(s * build.stance, 0, 0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
    if (q.down) {
      // Let the wrist follow the shoulder instead of stretching the arm
      // as the upper body tips back toward the ground.
      const limit = build.upper+build.fore;
      offset.subVectors(hand.position,arm.position);
      if (offset.lengthSq()>limit*limit) hand.position.copy(arm.position).add(offset.setLength(limit));
    }
    chain(arm, fore, hand, build.upper, build.fore, elbow);
    chain(thigh, shin, foot, build.thigh, build.shin, knee);
  }
}
