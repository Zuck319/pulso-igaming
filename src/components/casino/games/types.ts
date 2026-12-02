export interface InHouseGameProps {
  availableBalance: number;
  mode: 'real' | 'demo';
  onDebit: (amount: number, label: string) => boolean;
  onCredit: (amount: number, label: string) => void;
  onInsufficientBalance: () => void;
}
