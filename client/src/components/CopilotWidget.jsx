import React from 'react';
import CopilotDrawer from './copilot/CopilotDrawer.jsx';
import { useCopilotChat } from '../hooks/useCopilotChat.js';
import '../styles/copilot.css';

export default function CopilotWidget({
  open,
  onClose,
  triggerRef,
  continueConversationId = null,
  onShowOnHome,
}) {
  const chatState = useCopilotChat({ continueConversationId });

  return (
    <CopilotDrawer
      open={open}
      onClose={onClose}
      triggerRef={triggerRef}
      chatState={chatState}
      onShowOnHome={onShowOnHome}
    />
  );
}
