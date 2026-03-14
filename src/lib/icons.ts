import type { LucideIcon } from 'lucide-react'
import {
  Footprints, Flag, Target, Star, Zap, Rocket, Trophy, Crown,
  User, Users, UserCheck, UserPlus, Handshake, MessageCircle,
  Mail, Phone, Globe, Smartphone,
  FileText, FolderOpen, ClipboardList, PenLine, Files, Clipboard,
  CheckCircle, AlertCircle, Clock, Calendar, Flame, Lightbulb,
  ThumbsUp, ThumbsDown, Info, Settings, CreditCard, DollarSign,
  Building, Home, Heart, PartyPopper, Smile, Frown, Meh, Laugh,
  SmilePlus, HeartCrack, HelpCircle,
} from 'lucide-react'

export type IconName = string

// All icons available in the picker (journey + emotion)
export const ICON_MAP: Record<string, LucideIcon> = {
  // Journey
  Footprints, Flag, Target, Star, Zap, Rocket, Trophy, Crown,
  // People
  User, Users, UserCheck, UserPlus, Handshake, MessageCircle,
  Mail, Phone, Globe, Smartphone,
  // Documents
  FileText, FolderOpen, ClipboardList, PenLine, Files, Clipboard,
  // Status
  CheckCircle, AlertCircle, Clock, Calendar, Flame, Lightbulb,
  ThumbsUp, ThumbsDown, Info, Settings, CreditCard, DollarSign,
  Building, Home, Heart, PartyPopper,
  // Emotions
  Smile, SmilePlus, Laugh, Meh, Frown, HelpCircle, HeartCrack,
}

// Subset shown in the EmotionNode picker
export const EMOTION_ICONS: string[] = [
  'Smile', 'SmilePlus', 'Laugh', 'Meh', 'Frown', 'HelpCircle',
  'ThumbsUp', 'ThumbsDown', 'Heart', 'HeartCrack', 'Star', 'Zap',
  'Flame', 'AlertCircle', 'Info', 'Trophy',
]

// Groups for the StepModal icon picker
export const ICON_GROUPS: { label: string; names: string[] }[] = [
  { label: 'Jornada',     names: ['Footprints', 'Flag', 'Target', 'Rocket', 'Trophy', 'Crown', 'Star', 'Zap'] },
  { label: 'Pessoas',     names: ['User', 'Users', 'UserCheck', 'UserPlus', 'Handshake', 'MessageCircle', 'Heart', 'ThumbsUp'] },
  { label: 'Comunicação', names: ['Mail', 'Phone', 'Globe', 'Smartphone', 'MessageCircle', 'Info', 'AlertCircle', 'HelpCircle'] },
  { label: 'Documentos',  names: ['FileText', 'FolderOpen', 'ClipboardList', 'PenLine', 'Files', 'Clipboard', 'CreditCard', 'DollarSign'] },
  { label: 'Status',      names: ['CheckCircle', 'Clock', 'Calendar', 'Flame', 'Lightbulb', 'Settings', 'Building', 'PartyPopper'] },
]

export function getIcon(name: string): LucideIcon {
  return ICON_MAP[name] ?? Flag
}
