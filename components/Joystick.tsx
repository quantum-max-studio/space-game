import React, { useRef, useEffect, useState } from 'react';
import { Vector2 } from '../types';

interface JoystickProps {
  onMove: (vector: Vector2) => void;
  size?: number;
}

const Joystick: React.FC<JoystickProps> = ({ onMove, size = 120 }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [position, setPosition] = useState<Vector2>({ x: 0, y: 0 });
  const touchId = useRef<number | null>(null);

  const radius = size / 2;
  const knobSize = size / 3;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleStart = (e: TouchEvent | MouseEvent) => {
      e.preventDefault();
      setActive(true);
      const touch = (e as TouchEvent).changedTouches ? (e as TouchEvent).changedTouches[0] : (e as MouseEvent);
      if ((e as TouchEvent).changedTouches) touchId.current = (touch as Touch).identifier;
      updatePosition(touch.clientX, touch.clientY);
    };

    const handleMove = (e: TouchEvent | MouseEvent) => {
      if (!active) return;
      e.preventDefault();
      let clientX, clientY;
      
      if ((e as TouchEvent).changedTouches) {
         const touches = (e as TouchEvent).changedTouches;
         for (let i = 0; i < touches.length; i++) {
           if (touches[i].identifier === touchId.current) {
             clientX = touches[i].clientX;
             clientY = touches[i].clientY;
             break;
           }
         }
      } else {
        clientX = (e as MouseEvent).clientX;
        clientY = (e as MouseEvent).clientY;
      }

      if (clientX !== undefined && clientY !== undefined) {
        updatePosition(clientX, clientY);
      }
    };

    const handleEnd = (e: TouchEvent | MouseEvent) => {
      e.preventDefault();
      setActive(false);
      touchId.current = null;
      setPosition({ x: 0, y: 0 });
      onMove({ x: 0, y: 0 });
    };

    const updatePosition = (clientX: number, clientY: number) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + radius;
      const centerY = rect.top + radius;

      let dx = clientX - centerX;
      let dy = clientY - centerY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Clamp to radius
      if (distance > radius) {
        const ratio = radius / distance;
        dx *= ratio;
        dy *= ratio;
      }

      setPosition({ x: dx, y: dy });
      // Normalize output -1 to 1
      onMove({ x: dx / radius, y: dy / radius });
    };

    container.addEventListener('touchstart', handleStart, { passive: false });
    container.addEventListener('touchmove', handleMove, { passive: false });
    container.addEventListener('touchend', handleEnd, { passive: false });
    
    // Mouse fallback for testing
    container.addEventListener('mousedown', handleStart);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);

    return () => {
      container.removeEventListener('touchstart', handleStart);
      container.removeEventListener('touchmove', handleMove);
      container.removeEventListener('touchend', handleEnd);
      container.removeEventListener('mousedown', handleStart);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
    };
  }, [active, onMove, radius]);

  return (
    <div
      ref={containerRef}
      className="relative rounded-full bg-gray-800/50 border-2 border-cyan-500/30 backdrop-blur-sm"
      style={{
        width: size,
        height: size,
        touchAction: 'none'
      }}
    >
      <div
        ref={knobRef}
        className={`absolute rounded-full bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.6)] transition-transform duration-75 ${active ? 'scale-110' : ''}`}
        style={{
          width: knobSize,
          height: knobSize,
          top: '50%',
          left: '50%',
          marginTop: -knobSize / 2,
          marginLeft: -knobSize / 2,
          transform: `translate(${position.x}px, ${position.y}px)`
        }}
      />
    </div>
  );
};

export default Joystick;