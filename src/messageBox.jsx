import './App.css';
import { IconChevronRight } from '@tabler/icons-react';
import AvatarCustom from './avatar';

function MessageBox(props) {
    const { name, message, date, participants, onClick, buttonRef } = props;

    return (
        <button type="button" className="messageBox" onClick={onClick} ref={buttonRef}>
            <span className="messageRowAvatar" aria-hidden="true">
                <AvatarCustom participants={participants} />
            </span>
            <span className="messagePreview">
                <span className="messagePreviewHeading">
                    <span className="messageName">{name}</span>
                    {date && <span className="messageContent">{date}</span>}
                </span>
                <span className="messageContent messageSnippet">{message}</span>
            </span>
            <IconChevronRight className="messageRowChevron" aria-hidden="true" />
        </button>
    );
}

export default MessageBox;
