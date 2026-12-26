import './App.css';
import { ActionIcon, Anchor, Box, Popover, Text, Tooltip } from '@mantine/core';
import { IconChevronLeft, IconExternalLink, IconHeart, IconInfoCircle, IconThumbUp, IconThumbDown, IconMoodCrazyHappy, IconUserExclamation} from '@tabler/icons-react';
import AvatarCustom from './avatar';
import { formatArchiveDate, parseArchiveDate } from './archiveDate';
import { wikipediaArticles } from './wikipediaArticles';

function WikipediaEntry({ article: { title, description }, conversationName }) {
    const person = title.replace(/ \([^)]+\)$/, '');
    const label = conversationName ? 'Wikipedia: ' + person : person + ' on Wikipedia';
    return (
        <li>
            <Anchor
                size="sm"
                href={'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_'))}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label + ' (opens in a new tab)'}
            >
                {conversationName ? person === conversationName ? 'Wikipedia' : label : person}
                <IconExternalLink size={14} aria-hidden="true" />
            </Anchor>
            <Text span size="xs">{description}</Text>
        </li>
    );
}

function orderMessages(messages) {
    let previousTimestamp = -Infinity;
    return messages.map((message) => {
        const timestamp = parseArchiveDate(message.date)?.timestamp ?? null;
        const sortTimestamp = timestamp ?? previousTimestamp;
        previousTimestamp = sortTimestamp;
        return { message, timestamp, sortTimestamp };
    }).sort((a, b) => a.sortTimestamp - b.sortTimestamp);
}

function linkifyMessage(content) {
    if (typeof content !== 'string') return content;

    const parts = [];
    let offset = 0;
    for (const match of content.matchAll(/https?:\/\/(?:(?!https?:\/\/)[^\s<>"`])+/gi)) {
        let url = match[0];
        let excessClosings = (url.match(/\)/g)?.length ?? 0) - (url.match(/\(/g)?.length ?? 0);
        const schemeLength = url.indexOf('//') + 2;
        while (url.length > schemeLength) {
            const last = url.at(-1);
            if (/[.,!?;:']/.test(last)) {
                url = url.slice(0, -1);
            } else if (last === ')' && excessClosings > 0) {
                url = url.slice(0, -1);
                excessClosings--;
            } else {
                break;
            }
        }
        if (url.length === schemeLength) continue;

        parts.push(content.slice(offset, match.index));
        parts.push(<a key={match.index} href={url} target="_blank" rel="noopener noreferrer" className="messageLink">{url}</a>);
        offset = match.index + url.length;
    }

    if (!parts.length) return content;
    parts.push(content.slice(offset));
    return parts;
}

function MessageIn(props) {
    const { name, messages, participants, onBack, backButtonRef } = props;
    const articles = participants.map((participant) => wikipediaArticles.get(participant)).filter(Boolean);
    let curDate = null;
    let group = false;
    if(participants.length > 1){
        group = true;
    }
    let curPerson = null;
    return (
        <div className="message-in">
            <Box className='messageHeader'>
                <Box className='messageHeaderInner'>
                    <button
                        type="button"
                        className='messageHeaderBack'
                        aria-label="Back to messages"
                        onClick={onBack}
                        ref={backButtonRef}
                    >
                        <IconChevronLeft aria-hidden="true" />
                    </button>
                    <AvatarCustom participants={participants} />
                    {group && articles.length > 0 && (
                        <Popover
                            position="bottom-end"
                            width="min(18rem, calc(100vw - 2rem))"
                            shadow="md"
                            withinPortal={false}
                            trapFocus
                            returnFocus
                        >
                            <Popover.Target>
                                <ActionIcon variant="subtle" color="gray" size={44} aria-label="Who's in this chat">
                                    <IconInfoCircle size={20} aria-hidden="true" />
                                </ActionIcon>
                            </Popover.Target>
                            <Popover.Dropdown className="messageHeaderWikipediaPopover">
                                <ul className="wikipediaEntries" role="list">
                                    {articles.map((article) => <WikipediaEntry key={article.title} article={article} />)}
                                </ul>
                            </Popover.Dropdown>
                        </Popover>
                    )}
                </Box>
                <Text>
                    {name.length > 40 ? name.substring(0, 37) + '...' : name}
                </Text>
                {!group && articles.length > 0 && (
                    <ul className="wikipediaEntries messageHeaderWikipedia" role="list">
                        <WikipediaEntry article={articles[0]} conversationName={name} />
                    </ul>
                )}
            </Box>
            <Box className='textContainer'>
                {orderMessages(messages).map(({ message, timestamp }, i) => {
                    const showDate = timestamp !== null && (curDate === null || timestamp - curDate > 1800000);
                    if (showDate) curDate = timestamp;
                    let showReaction = false;
                    if (message.reactions && message.reactions.toLowerCase().includes('like')) {
                        showReaction = 'like';
                    }
                    if (message.reactions && message.reactions.toLowerCase().includes('love')) {
                        showReaction = 'love';
                    }
                    // laugh
                    if (message.reactions && message.reactions.toLowerCase().includes('laugh')) {
                        showReaction = 'laugh';
                    }
                    // emphasize
                    if (message.reactions && message.reactions.toLowerCase().includes('emphasize')) {
                        showReaction = 'emphasize';
                    }
                    // dislike
                    if (message.reactions && message.reactions.toLowerCase().includes('dislike')) {
                        showReaction = 'dislike';
                    }
                    if (message.sender && message.sender.toLowerCase().includes('self')) {
                        return (
                            <div key={i} className='myMessageContainer'>
                                {showDate ? <Box className='dateText'><Text inherit>{formatArchiveDate(timestamp)}</Text></Box> : null}
                                <Box className='myTextLast'>
                                    <Text>{linkifyMessage(message.content)}</Text>
                                </Box>
                                {showReaction === 'love' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Love' position='right'><Box className='myReaction'><IconHeart size={12} fill={'red'} color={'red'} /></Box></Tooltip> : null}
                                {showReaction === 'like' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Like' position='right'><Box className='myReaction'><IconThumbUp size={12} fill={'yellow'} color={'yellow'} /></Box></Tooltip> : null}
                                {showReaction === 'laugh' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Laugh' position='right'><Box className='myReaction'><IconMoodCrazyHappy size={12} color={'white'} /></Box></Tooltip> : null}
                                {showReaction === 'emphasize' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Emphasize' position='right'><Box className='myReaction'><IconUserExclamation size={12} color={'white'} /></Box></Tooltip> : null}
                                {showReaction === 'dislike' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Dislike' position='right'><Box className='myReaction'><IconThumbDown size={12} fill={'yellow'} color={'yellow'} /></Box></Tooltip> : null}
                            </div>
                        )
                    } else {
                        let showName = false;
                        if (curPerson !== message.sender) {
                            showName = true;
                        }
                        curPerson = message.sender;
                        return (
                            <div key={i}>
                                {showDate ? <Box className='dateText'><Text inherit>{formatArchiveDate(timestamp)}</Text></Box> : null}
                                {(group && (showDate || showName)) && <div className='messageSender'>{message.sender}</div>}
                                <Box className='otherTextLast'>
                                    <Text>{linkifyMessage(message.content)}</Text>
                                </Box>
                                {showReaction === 'love' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Love' position='left'><Box className='otherReaction'><IconHeart size={12} fill={'red'} color={'red'} /></Box></Tooltip> : null}
                                {showReaction === 'like' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Like' position='left'><Box className='otherReaction'><IconThumbUp size={12} fill={'yellow'} color={'yellow'} /></Box></Tooltip> : null}
                                {showReaction === 'laugh' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Laugh' position='left'><Box className='otherReaction'><IconMoodCrazyHappy size={12} color={'white'} /></Box></Tooltip> : null}
                                {showReaction === 'emphasize' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Emphasize' position='left'><Box className='otherReaction'><IconUserExclamation size={12} color={'white'} /></Box></Tooltip> : null}
                                {showReaction === 'dislike' ? <Tooltip  events={{ hover: true, touch: true, focus: true }} label='Dislike' position='left'><Box className='otherReaction'><IconThumbDown size={12} fill={'yellow'} color={'yellow'} /></Box></Tooltip> : null}
                            </div>
                        )
                    }
                })}
            </Box>
        </div>
    );
}

export default MessageIn;
