const sectionIcons = {
  "02": ["win2000/calendar-0", "win2000/time_and_date-0", "win2000/help_book_big-0", "win2000/connected_world-0"],
  "03": [
    "win2000/briefcase-0",
    "win2000/html-0",
    "win2000/directory_open_cabinet-0",
    "win2000/display_properties-0",
  ],
  "04": ["win9x/keyboard_musical_midi", "mixer_sound-0", "win9x/midi_bl-0", "win9x/soundpur-0"],
  "05": ["playlist", "win9x/media_player_file-0", "win9x/file_cd", "win9x/cd_audio_cd-0"],
  "06": ["win9x/media_player-0", "win9x/mixer_cd_sound-0", "win9x/loudspeaker_rays-0", "win9x/world_phonereceiver-0"],
  "07": ["win9x/sysmon_1000", "win9x/network_normal_two_pcs-0", "win9x/server_window", "win9x/network_drive_world-0"],
  "08": ["win9x/computer_explorer-0", "win9x/chip_ramdrive-0", "win9x/hard_disk_drives-0", "win9x/keyboard-0"],
  404: ["win2000/msg_warning-0", "win9x/file_question-0", "win31/doctor_watson-0", "win9x/help_question_mark-0"],
};

export default function Title({ num, title, description }) {
  const icons = sectionIcons[num] || sectionIcons["404"];

  return (
    <div className="section-heading">
      <div className="section-icons">
        {icons.map((icon, index) => (
          <img
            key={icon}
            className="section-icon"
            src={`/retro/${icon}.png`}
            alt=""
            aria-hidden="true"
            style={{ "--i": index }}
          />
        ))}
      </div>
      <h1>
        {title}
        <span>.</span>
      </h1>
      <p>{description}</p>
    </div>
  );
}
