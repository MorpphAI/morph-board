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
  // Touchpoint / channel icons
  Video, MessageSquare, Send, Monitor, Headphones, MapPin,
  Building2, Printer, QrCode, Wifi, Bell, Instagram, Twitter,
  Youtube, Linkedin, Facebook,
} from 'lucide-react'

export type IconName = string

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
  // Channels
  Video, MessageSquare, Send, Monitor, Headphones, MapPin,
  Building2, Printer, QrCode, Wifi, Bell,
  Instagram, Twitter, Youtube, Linkedin, Facebook,
}

// Subset for EmotionNode picker
export const EMOTION_ICONS: string[] = [
  'Smile', 'SmilePlus', 'Laugh', 'Meh', 'Frown', 'HelpCircle',
  'ThumbsUp', 'ThumbsDown', 'Heart', 'HeartCrack', 'Star', 'Zap',
  'Flame', 'AlertCircle', 'Info', 'Trophy',
]

// Subset for TouchpointNode picker
export const TOUCHPOINT_ICONS: string[] = [
  // Messaging
  'MessageCircle', 'MessageSquare', 'Send', 'Mail', 'Bell',
  // Voice / Video
  'Phone', 'Video', 'Headphones',
  // Web / Digital
  'Globe', 'Monitor', 'Wifi', 'Smartphone', 'QrCode',
  // Social
  'Instagram', 'Twitter', 'Youtube', 'Linkedin', 'Facebook',
  // In person
  'MapPin', 'Building', 'Building2', 'Handshake', 'Users',
  // Docs / Process
  'FileText', 'PenLine', 'Printer', 'CreditCard', 'Settings',
]

// Preset colors for touchpoint channel color
export const TOUCHPOINT_COLORS: string[] = [
  '#25D366', // WhatsApp green
  '#0ea5e9', // Sky blue (email)
  '#8b5cf6', // Purple (web)
  '#f59e0b', // Amber (docs)
  '#ef4444', // Red (video)
  '#5B6EF5', // Morph primary
  '#10b981', // Emerald
  '#f43f5e', // Rose
  '#64748b', // Slate
  '#0f172a', // Dark
]

// Groups for StepModal icon picker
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
