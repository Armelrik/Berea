import type { ArtVariant } from '@berea/shared';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * Illustrations vectorielles légères, en attendant la banque d'images définitive.
 * Elles reprennent les ambiances des maquettes (lever de soleil, chemin, colonnes…).
 */
export function Art({ variant, style }: { variant: ArtVariant; style?: StyleProp<ViewStyle> }) {
  return (
    <Svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" style={[{ width: '100%', height: '100%' }, style]}>
      <Defs>
        <LinearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1B4F8F" />
          <Stop offset="0.55" stopColor="#5C8FC4" />
          <Stop offset="0.85" stopColor="#F2C27B" />
          <Stop offset="1" stopColor="#F6D9A6" />
        </LinearGradient>
        <LinearGradient id="day" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#7DB6E8" />
          <Stop offset="0.7" stopColor="#E9D8B4" />
          <Stop offset="1" stopColor="#F4C77D" />
        </LinearGradient>
        <LinearGradient id="night" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0A1F45" />
          <Stop offset="1" stopColor="#1D5AA0" />
        </LinearGradient>
        <LinearGradient id="sunset" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3D5E95" />
          <Stop offset="0.6" stopColor="#E99E5C" />
          <Stop offset="1" stopColor="#F7D08A" />
        </LinearGradient>
        <LinearGradient id="warm" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F3E3C8" />
          <Stop offset="1" stopColor="#C9A57A" />
        </LinearGradient>
        <RadialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#FFF6D6" stopOpacity="1" />
          <Stop offset="0.4" stopColor="#FFE3A0" stopOpacity="0.8" />
          <Stop offset="1" stopColor="#FFE3A0" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {SCENES[variant]()}
    </Svg>
  );
}

const Sun = ({ x, y, r = 14 }: { x: number; y: number; r?: number }) => (
  <G>
    <Circle cx={x} cy={y} r={r * 4} fill="url(#glow)" />
    <Circle cx={x} cy={y} r={r} fill="#FFF4D2" />
  </G>
);

const Mountains = () => (
  <G>
    <Path d="M0 120 L50 85 L95 110 L150 70 L205 105 L250 80 L300 100 L300 170 L0 170 Z" fill="#4E7DB5" opacity={0.75} />
    <Path d="M0 140 L60 108 L120 132 L180 100 L240 128 L300 112 L300 170 L0 170 Z" fill="#2F5E98" />
    <Path d="M0 158 L80 135 L160 152 L230 132 L300 150 L300 170 L0 170 Z" fill="#1A3F70" />
  </G>
);

const Person = ({ x, s = 1, fill = '#152238' }: { x: number; s?: number; fill?: string }) => (
  <G transform={`translate(${x} ${118 - 30 * s}) scale(${s})`}>
    <Circle cx={0} cy={0} r={6} fill={fill} />
    <Path d="M-11 34 C-11 16 -8 8 0 8 C8 8 11 16 11 34 Z" fill={fill} />
  </G>
);

const SCENES: Record<ArtVariant, () => React.ReactElement> = {
  sunrise: () => (
    <G>
      <Rect width={300} height={170} fill="url(#dawn)" />
      <Sun x={205} y={92} r={13} />
      <Mountains />
      <Path d="M246 64 h6 v12 h10 v6 h-10 v34 h-6 v-34 h-10 v-6 h10 Z" fill="#3A2A1C" />
      <Path d="M220 122 C235 110 262 108 290 118 L300 170 L215 170 Z" fill="#2B2420" opacity={0.85} />
    </G>
  ),
  path: () => (
    <G>
      <Rect width={300} height={170} fill="url(#day)" />
      <Sun x={150} y={78} r={12} />
      <Path d="M0 110 C60 92 120 104 170 96 C220 88 260 98 300 92 L300 170 L0 170 Z" fill="#8DB46A" />
      <Path d="M0 130 C80 112 160 128 300 112 L300 170 L0 170 Z" fill="#5E8F45" />
      <Path d="M140 170 C150 150 120 135 150 118 C165 110 158 102 152 98 L160 98 C172 106 176 114 162 124 C142 138 178 152 175 170 Z" fill="#D9C7A0" />
      <Path d="M228 108 v-26" stroke="#4B3622" strokeWidth={4} />
      <Circle cx={228} cy={72} r={20} fill="#3F7A3A" />
      <Circle cx={214} cy={80} r={14} fill="#4C8A43" />
      <Circle cx={243} cy={80} r={14} fill="#4C8A43" />
    </G>
  ),
  network: () => (
    <G>
      <Rect width={300} height={170} fill="url(#night)" />
      {[
        [40, 40], [90, 22], [150, 34], [210, 20], [260, 46], [70, 76], [130, 70], [190, 64], [240, 84],
      ].map(([x, y], i, arr) => (
        <G key={i}>
          {i > 0 && <Path d={`M${arr[i - 1][0]} ${arr[i - 1][1]} L${x} ${y}`} stroke="#8CCBFA" strokeWidth={0.8} opacity={0.6} />}
          <Circle cx={x} cy={y} r={2.5} fill="#CFE7FB" />
        </G>
      ))}
      <Path d="M150 70 L150 70" />
      <Circle cx={150} cy={130} r={60} fill="url(#glow)" opacity={0.5} />
      <Path d="M70 140 C110 122 140 126 150 136 C160 126 190 122 230 140 L230 152 C190 136 162 140 150 150 C138 140 110 136 70 152 Z" fill="#F5F0E6" />
      <Path d="M150 136 L150 150" stroke="#C8BBA0" strokeWidth={1.5} />
    </G>
  ),
  columns: () => (
    <G>
      <Rect width={300} height={170} fill="url(#day)" />
      <Path d="M0 120 L70 96 L140 116 L220 92 L300 112 L300 170 L0 170 Z" fill="#9BB5C9" opacity={0.7} />
      <Rect x={0} y={140} width={300} height={30} fill="#C9B48E" />
      <Rect x={50} y={52} width={200} height={10} fill="#E8D9B9" />
      <Path d="M44 52 L150 30 L256 52 Z" fill="#DCCBA6" />
      {[64, 102, 140, 178, 216].map((x) => (
        <G key={x}>
          <Rect x={x} y={62} width={16} height={78} fill="#EFE3C8" />
          <Rect x={x + 3} y={62} width={2} height={78} fill="#D3C2A0" />
          <Rect x={x + 10} y={62} width={2} height={78} fill="#D3C2A0" />
        </G>
      ))}
    </G>
  ),
  people: () => (
    <G>
      <Rect width={300} height={170} fill="url(#sunset)" />
      <Sun x={150} y={100} r={14} />
      <Path d="M0 118 L80 104 L150 116 L230 100 L300 112 L300 170 L0 170 Z" fill="#5B6C93" opacity={0.7} />
      <Path d="M40 170 C60 128 240 128 260 170 Z" fill="#2B2F3A" />
      <Person x={105} s={0.9} />
      <Person x={135} s={1} />
      <Person x={168} s={0.95} />
      <Person x={198} s={0.88} />
    </G>
  ),
  desk: () => (
    <G>
      <Rect width={300} height={170} fill="url(#warm)" />
      <Rect x={0} y={118} width={300} height={52} fill="#9C7552" />
      <G transform="rotate(-8 120 110)">
        <Rect x={60} y={80} width={130} height={70} rx={4} fill="#FBF8F1" />
        {[94, 106, 118, 130].map((y) => (
          <Path key={y} d={`M72 ${y} H178`} stroke="#B9C3D4" strokeWidth={1.4} />
        ))}
        <Path d="M150 140 L196 96" stroke="#1E2532" strokeWidth={4} strokeLinecap="round" />
      </G>
      <Rect x={220} y={70} width={44} height={50} rx={6} fill="#FFFFFF" />
      <Path d="M264 82 C278 82 278 106 264 106" stroke="#FFFFFF" strokeWidth={5} fill="none" />
      <Rect x={224} y={74} width={36} height={8} rx={3} fill="#6B4528" />
    </G>
  ),
  mosque: () => (
    <G>
      <Rect width={300} height={170} fill="url(#sunset)" />
      <Sun x={70} y={60} r={10} />
      <Path d="M100 130 C100 90 200 90 200 130 Z" fill="#2C3550" />
      <Rect x={95} y={128} width={110} height={42} fill="#2C3550" />
      <Rect x={222} y={60} width={10} height={110} fill="#2C3550" />
      <Path d="M220 60 L227 40 L234 60 Z" fill="#2C3550" />
      <Rect x={68} y={80} width={10} height={90} fill="#2C3550" />
      <Path d="M66 80 L73 62 L80 80 Z" fill="#2C3550" />
      <Rect x={0} y={160} width={300} height={10} fill="#1E2438" />
    </G>
  ),
  'open-arms': () => (
    <G>
      <Rect width={300} height={170} fill="url(#sunset)" />
      <Sun x={150} y={70} r={18} />
      <Path d="M0 140 C90 124 210 124 300 140 L300 170 L0 170 Z" fill="#2E3446" />
      <G transform="translate(150 100)">
        <Circle cx={0} cy={-12} r={8} fill="#141A26" />
        <Path d="M-8 0 C-8 30 8 30 8 0 L8 40 L-8 40 Z" fill="#141A26" />
        <Path d="M-6 2 L-40 -30" stroke="#141A26" strokeWidth={6} strokeLinecap="round" />
        <Path d="M6 2 L40 -30" stroke="#141A26" strokeWidth={6} strokeLinecap="round" />
      </G>
    </G>
  ),
  book: () => (
    <G>
      <Rect width={300} height={170} fill="url(#night)" />
      <Circle cx={150} cy={100} r={80} fill="url(#glow)" opacity={0.55} />
      <Path d="M50 130 C100 104 136 110 150 124 C164 110 200 104 250 130 L250 146 C200 122 164 126 150 140 C136 126 100 122 50 146 Z" fill="#F4EEE2" />
      {[0, 1, 2, 3].map((i) => (
        <G key={i}>
          <Path d={`M70 ${126 - i * 0} C100 ${112 + i * 3} 125 ${114 + i * 3} 142 ${124 + i * 3}`} stroke="#C9BC9E" strokeWidth={0.8} fill="none" />
          <Path d={`M230 ${126} C200 ${112 + i * 3} 175 ${114 + i * 3} 158 ${124 + i * 3}`} stroke="#C9BC9E" strokeWidth={0.8} fill="none" />
        </G>
      ))}
    </G>
  ),
};
