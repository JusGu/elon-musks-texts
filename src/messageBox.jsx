import './App.css';
import { IconChevronRight } from '@tabler/icons-react';
import AvatarCustom from './avatar';

function MessageBox(props) {
    const { name, message, time, participants, onClick, buttonRef } = props;
    const displayed_time = time.split(" ")[0];

    return (
        <button type="button" className="messageBox" onClick={onClick} ref={buttonRef}>
            <span className="messageRowAvatar" aria-hidden="true">
                <AvatarCustom participants={participants} />
            </span>
            <span className="messagePreview">
                <span className="messagePreviewHeading">
                    <span className="messageName">{name}</span>
                    <span className="messageContent">{displayed_time}</span>
                </span>
                <span className="messageContent messageSnippet">{message}</span>
            </span>
            <IconChevronRight className="messageRowChevron" aria-hidden="true" />
        </button>
    );
}

export default MessageBox;
