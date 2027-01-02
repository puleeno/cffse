import {
  BookOpen,
  Code2,
  Compass,
  Database,
  Globe,
  Image as ImageIcon,
  Layers,
  Mail,
  Rocket,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { MenuIconKey } from '../types/site';

export function MenuIcon({
  name,
  className = 'w-4 h-4',
}: {
  name?: MenuIconKey;
  className?: string;
}) {
  switch (name) {
    case 'layers':
      return <Layers className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'mail':
      return <Mail className={className} />;
    default:
      return null;
  }
}
