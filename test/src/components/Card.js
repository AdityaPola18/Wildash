import { cn } from '../utils/helpers';

export const Card = ({ children, className = '' }) => (
  <div className={cn('bg-white rounded-lg shadow-md p-6', className)}>
    {children}
  </div>
);