import './App.css';
import { Avatar, Tooltip } from '@mantine/core';

export const contactPhotos = {
    "Adeo Ressi": "adeo-ressi.webp",
    "Alex Stillings": "alex-stillings.webp",
    "Antonio Gracias": "antonio-gracias.webp",
    "Bill Gurley": "bill-gurley.webp",
    "Bret Taylor": "bret-taylor.webp",
    "Brian Acton": "brian-acton.webp",
    "Brian Kingston": "brian-kingston.webp",
    "David Sacks": "david-sacks.webp",
    "Dr Jabour": "dr-jabour.webp",
    "Egon Durban": "egon-durban.webp",
    "Gayle King": "gayle-king.webp",
    "Ira Ehrenpreis": "ira-ehrenpreis.webp",
    "Jack Dorsey": "jack-dorsey.webp",
    "Jake Sherman": "jake-sherman.webp",
    "James Gorman": "james-gorman.webp",
    "James Murdoch": "james-murdoch.webp",
    "Jared Birchall": "jared-birchall.webp",
    "Jason Calacanis": "jason-calacanis.webp",
    "Joe Lonsdale": "joe-lonsdale.webp",
    "Joe Rogan": "joe-rogan.webp",
    "John Elkann": "john-elkann.webp",
    "Justin Roiland": "justin-roiland.webp",
    "Kathryn Murdoch": "kathryn-murdoch.webp",
    "Ken Griffin": "ken-griffin.webp",
    "Kimbal Musk": "kimbal-musk.webp",
    "Larry Ellison": "larry-ellison.webp",
    "Marc Benioff": "marc-benioff.webp",
    "Marc Merrill (Riot)": "marc-merrill-riot.webp",
    "Martha Twitter NomGov": "martha-lane-fox.webp",
    "Mathias Dopfner": "mathias-dopfner.webp",
    "Michael Grimes": "michael-grimes.webp",
    "Michael Kives": "michael-kives.webp",
    "Omead Afshar": "omead-afshar.webp",
    "Parag Agrawal": "parag-agrawal.webp",
    "Reid Hoffman": "reid-hoffman.webp",
    "Sam Bankman-Fried": "sam-bankman-fried.webp",
    "Satya Nadella": "satya-nadella.webp",
    "Sean Parker": "sean-parker.webp",
    "Steve Davis": "steve-davis.webp",
    "Steve Jurvetson": "steve-jurvetson.webp",
    "Tim Urban": "tim-urban.webp",
    "TJ": "talulah-riley.webp",
    "Viv Hantusch": "viv-hantusch.webp",
    "Will MacAskill": "will-macaskill.webp",
};

function AvatarCustom(props) {
    //  replace Satya with Satya Nadella
    //  replace Sam BF with Sam Bankman-Fried
    //  replace Parag with Parag Agrawal
    //  replace BL Lee with Bill Gurley
    //  replace Mathias D\u00f6pfner with Mathias Dopfner
    const { participants } = props;
    // participants is an array of strings
    let displayed_participants = participants.map((participant) => {
        if (participant === "Satya") {
            return "Satya Nadella";
        } else if (participant === "Sam BF") {
            return "Sam Bankman-Fried";
        } else if (participant === "Parag") {
            return "Parag Agrawal";
        } else if (participant === "BL Lee") {
            return "Bill Gurley";
        } else if (participant === "Mathias D\u00f6pfner") {
            return "Mathias Dopfner";
        } else {
            return participant;
        }
    });
    const truncatedParticipants = [];
    let additional = 0;
    if (participants.length > 2) {
        truncatedParticipants.push(displayed_participants[0]);
        additional = participants.length - 1;
    } else if (participants.length === 2) {
        truncatedParticipants.push(displayed_participants[0]);
        truncatedParticipants.push(displayed_participants[1]);
    } else {
        truncatedParticipants.push(displayed_participants[0]);
    }

    return (
        <Tooltip.Group openDelay={300} closeDelay={100}>
            <Avatar.Group component="span" spacing="sm">
                {truncatedParticipants.map((participant) => {
                    const filename = Object.hasOwn(contactPhotos, participant) ? contactPhotos[participant] : undefined;

                    return (
                        <Tooltip events={{ hover: true, touch: true, focus: true }} key={participant ?? ''} label={participant}>
                            <Avatar
                                component="span"
                                radius={'xl'}
                                style={{ width: '50px', height: '50px', border: 'none'}}
                                src={filename ? `${import.meta.env.BASE_URL}pfps/${filename}` : undefined}
                                alt={participant}
                                name={participant}
                                color={participant ? "initials" : undefined}
                                imageProps={{ loading: 'lazy', decoding: 'async', width: 50, height: 50 }}
                            />
                        </Tooltip>
                    );
                })}
                {additional > 0 && (
                    <Tooltip events={{ hover: true, touch: true, focus: true }} label={(participants).slice(1).join(', ')}>
                        <Avatar
                            component="span"
                            radius={'xl'}
                            style={{ width: '50px', height: '50px', border: 'none'}}
                            key={additional}
                        >
                            +{additional}
                        </Avatar>
                    </Tooltip>
                )
                }

            </Avatar.Group>
        </Tooltip.Group>
    );
}
export default AvatarCustom;